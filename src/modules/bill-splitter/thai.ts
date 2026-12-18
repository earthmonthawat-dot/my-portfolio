import * as ort from "onnxruntime-web/wasm";
import alphabet from "./alphabet.json";
import type { Line } from "tesseract.js";

ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths =
  "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/";
let model: Promise<ort.InferenceSession> | undefined;

// PP-OCRv5 mobile recognition expects BGR planes with height 48.
async function recognize(
  session: ort.InferenceSession,
  source: HTMLCanvasElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const width = Math.min(1440, Math.ceil((48 * w) / h));
  const stride = Math.max(320, Math.ceil(width / 32) * 32);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = 48;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(source, x, y, w, h, 0, 0, width, 48);
  const pixels = ctx.getImageData(0, 0, width, 48).data;
  const input = new Float32Array(3 * stride * 48);
  for (let i = 0; i < 48; i++)
    for (let j = 0; j < width; j++)
      for (let k = 0; k < 3; k++)
        input[(k * 48 + i) * stride + j] =
          pixels[(i * width + j) * 4 + 2 - k] / 127.5 - 1;
  const result = await session.run({
    [session.inputNames[0]]: new ort.Tensor("float32", input, [
      1,
      3,
      48,
      stride,
    ]),
  });
  const { dims, data } = result[session.outputNames[0]];
  if (dims[2] !== alphabet.length)
    throw Error("Unexpected OCR alphabet " + dims[2]);
  let last = 0,
    text = "",
    score = 0,
    count = 0;
  for (let i = 0; i < data.length; i += dims[2]) {
    let best = 0;
    for (let j = 1; j < dims[2]; j++)
      if (data[i + j] > data[i + best]) best = j;
    if (best && best !== last) {
      text += alphabet[best];
      score += Number(data[i + best]);
      count++;
    }
    last = best;
  }
  return { text: text.trim(), score: score / (count || 1) };
}

function loadModel() {
  model ??= ort.InferenceSession.create("/ocr/th-v5.onnx", {
    executionProviders: ["wasm"],
    logSeverityLevel: 3,
  }).catch((e) => {
    model = undefined;
    throw e;
  });
  return model;
}
export async function refine(
  source: HTMLCanvasElement,
  rows: Line[],
  table: boolean,
) {
  const session = await loadModel();
  const replacements = new Map<string, string>();
  for (const row of rows) {
    const raw = row.text.trim();
    const parts = raw.match(
      /^([|.\s]*\d+\s+)?(.+?)\s+([\d,]+\.\d{2}(?:\s+[|ก-ฮ])?)$/,
    );
    if (!parts && (table || !/^[|.\s]*(?:[1-9]\d?\s*[xX×%ม.]|[Ii]x)/.test(raw)))
      continue;
    const label = (parts?.[2] ?? raw).trim();
    if (!/[ก-๙]/.test(label) && !/^\d/.test(raw)) continue;
    const words = row.words.filter((w) => !/^([|.,!']+)$/.test(w.text));
    const price = words.findIndex((w) => /^[\d,]+\.\d{2}$/.test(w.text));
    if (price === 0 || !words.length) continue;
    const labels = words.slice(0, price < 0 ? undefined : price);
    const first = labels[0].bbox;
    if (
      labels.length > 1 &&
      /^\d+$/.test(labels[0].text) &&
      labels[1].bbox.x0 - first.x1 > first.y1 - first.y0
    )
      labels.shift();
    const x = Math.min(...labels.map((w) => w.bbox.x0)),
      y = Math.min(...labels.map((w) => w.bbox.y0));
    const width = Math.max(...labels.map((w) => w.bbox.x1)) - x,
      height = Math.max(...labels.map((w) => w.bbox.y1)) - y;
    const pad = Math.round(height * 0.05);
    let v = await recognize(
      session,
      source,
      x - pad,
      y - pad,
      width + 2 * pad,
      height + 2 * pad,
    );
    const extra = Math.round(height * 0.32);
    const wider = await recognize(
      session,
      source,
      x - extra,
      y - pad,
      width + 2 * extra,
      height + 2 * pad,
    );

    if (!table && wider.score >= v.score - 0.025) v = wider;
    const name = v.text
      .replace(/^\d+\s*[x×]\s*/i, "")
      .replace(/^\d+\s+(?=[ก-ฮ])/, "")
      .trim();
    if (!name) continue;
    if (
      table &&
      parts &&
      !/[ก-ฮ]/.test(label) &&
      v.text === wider.text &&
      v.score > 0.93 &&
      /^[a-zA-Z]/.test(name)
    ) {
      // Restore spacing or an ambiguous symbol only when both crops agree.
      if (name.replaceAll(" ", "").length === label.replaceAll(" ", "").length)
        row.text = (parts[1] ?? "") + name + " " + parts[3];
      continue;
    }
    if (!/[ก-ฮ]/.test(name)) continue;
    if (table) {
      // Prefer the existing text if the second pass disagrees on several characters.
      if (!parts || v.score < 0.9 || name.length !== label.length) continue;
      const changes = [...name].filter(
        (letter, i) => letter !== label[i],
      ).length;
      // At the crop boundary, a clipped final glyph is less reliable.
      if (changes !== 1 || (name.at(-1) !== label.at(-1) && v.score < 0.96))
        continue;
      row.text = (parts[1] ?? "") + name + " " + parts[3];
    } else if (v.score >= 0.74) {
      replacements.set(
        raw
          .replace(/^[|,.!'"\s]+/, "")
          .replace(/\s+฿?[\d,]+\.\d{2}(?:\s*[|)])?$/, "")
          .trim(),
        name,
      );
    }
  }
  return replacements;
}

// A curled receipt has a different baseline on each line. Use the height of
// the printed amounts as a local scale, independent of the camera resolution.
function median(values: number[]) {
  return values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
}
export async function stackedLabels(
  source: HTMLCanvasElement,
  rows: Line[],
  amounts: string[],
) {
  const price = /^[\d,]+\.\d\d$/;
  const prices = rows.flatMap((row) =>
    row.words.filter(
      (w) => price.test(w.text) && Number(w.text.replaceAll(",", "")) > 0,
    ),
  );
  if (
    prices.length !== amounts.length ||
    prices.some((p, i) => p.text !== amounts[i])
  )
    return;
  const unit = median(prices.map((w) => w.bbox.y1 - w.bbox.y0));
  const edge = Math.min(...prices.map((w) => w.bbox.x0)) - unit * 0.25;
  if (unit < 8 || edge < unit * 3) return;
  const bands = rows.flatMap((row) => {
    const words = row.words.filter(
      (w) => w.bbox.x0 < edge && !/^[|.,!']+$/.test(w.text),
    );
    if (!words.length) return [];
    const mid = median(words.map((w) => (w.bbox.y0 + w.bbox.y1) / 2));
    return [{ mid, words, priced: row.words.some((w) => prices.includes(w)) }];
  });
  const start = bands.findIndex((b) => b.priced);
  const end = bands.findLastIndex((b) => b.priced);
  if (
    !bands.slice(start, end + 1).some((b) => !b.priced) ||
    start < 0 ||
    bands.filter((b) => b.priced).length !== amounts.length
  )
    return;
  const session = await loadModel();
  const { width: W, height: H } = source;
  const px = source.getContext("2d")!.getImageData(0, 0, W, H).data;
  const out: { text: string; score: number }[][] = [];
  let pending = false;
  for (let i = start; i <= end; i++) {
    const { words, priced } = bands[i];
    let mid = bands[i].mid;
    // OCR may split a single slanted line into overlapping fragments.
    if (
      !priced &&
      bands[i + 1]?.priced &&
      Math.abs(bands[i + 1].mid - mid) < unit * 0.7
    ) {
      bands[i + 1].words.unshift(...words);
      continue;
    }
    const prefix = /^(?:\d+|[iIsS])[x×]$/i.test(words[0].text);
    // Oversized word boxes can overlap the next row. Anchor to the
    // middle of the printed strokes rather than the box in that case.
    if (median(words.map((w) => w.bbox.y1 - w.bbox.y0)) > unit * 2.5) {
      const heights = words
        .filter((w) => w.bbox.y1 - w.bbox.y0 < unit * 1.5)
        .map((w) => (w.bbox.y0 + w.bbox.y1) / 2);
      if (heights.length) mid = median(heights);
    }
    const lo = Math.min(...words.map((w) => w.bbox.x0)),
      hi = Math.max(...words.map((w) => w.bbox.x1)),
      center = (lo + hi) / 2;
    const left = Math.max(
      0,
      Math.round(prefix ? words[0].bbox.x1 + unit * 0.1 : lo - unit * 0.2),
    );
    const right = Math.min(edge, hi + unit * 0.2);
    const points: number[] = [];
    for (
      let y = Math.max(0, Math.floor(mid - unit * 1.35));
      y < Math.min(H, mid + unit * 1.35);
      y++
    ) {
      for (let x = left; x <= right; x++) {
        const j = 4 * (y * W + x);
        if (px[j] < 122 && px[j] - px[j + 2] < 34 && px[j + 3])
          points.push(x, y);
      }
    }
    let angle = 0,
      best = 0;
    if (hi - lo > unit * 4) {
      for (let slope = -0.12; slope <= 0.12; slope += 0.01) {
        const bins = new Uint16Array(Math.ceil(unit * 1.25) + 1);
        for (let j = 0; j < points.length; j += 2) {
          const offset = points[j + 1] - mid - (points[j] - center) * slope;
          if (Math.abs(offset) < unit * 0.61)
            bins[Math.round(offset + unit * 0.61)]++;
        }
        const score = bins.reduce((s, n) => s + n * n, 0);
        if (score > best) {
          best = score;
          angle = slope;
        }
      }
    }
    let x0 = W,
      x1 = 0,
      y0 = H,
      y1 = -H;
    for (let j = 0; j < points.length; j += 2) {
      const x = points[j],
        y = points[j + 1] - mid - (x - center) * angle;
      if (Math.abs(y) >= unit * 0.83) continue;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
    const begins =
      prefix || /^\d+\s*[x×ม]/i.test(words.map((w) => w.text).join(""));
    if (!out.length || begins || (!pending && priced)) {
      out.push([]);
      pending = true;
    }
    if (priced) pending = false;
    if (x1 <= x0 || y1 <= y0) continue;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = unit * 3;
    const g = c.getContext("2d")!;
    const base = Math.round(c.height / 2);
    g.setTransform(1, -angle, 0, 1, 0, base - mid + center * angle);
    g.drawImage(source, 0, 0);
    const pad = Math.round(unit * 0.12);
    const variants: { text: string; score: number }[] = [];
    for (const factor of prefix ? [0.15, 0.12, 0, 0.24] : [0.12, 0, 0.24]) {
      const m = Math.round(unit * factor);
      const v = await recognize(
        session,
        c,
        x0 - pad,
        base + y0 - m,
        x1 - x0 + 2 * pad,
        y1 - y0 + 2 * m,
      );
      const text = v.text.replace(/^(?:\d+|[Ii])?\s*[x×]\s*/i, "").trim();
      if (text && v.score > 0.58)
        variants.push({
          text,
          score: v.score + (factor === (prefix ? 0.15 : 0.12) ? 0.035 : 0),
        });
    }
    // Perspective can tilt stems in the opposite direction to the baseline.
    if (!begins && x1 - x0 > unit * 5) {
      for (const tilt of [0.09, 0.18]) {
        const adjusted = document.createElement("canvas");
        adjusted.width = W;
        adjusted.height = c.height;
        const ctx = adjusted.getContext("2d")!;
        ctx.setTransform(1, 0, tilt, 1, -base * tilt, 0);
        ctx.drawImage(c, 0, 0);
        const m = Math.round(unit * 0.22);
        const v = await recognize(
          session,
          adjusted,
          x0 - pad,
          base + y0 - m,
          x1 - x0 + 2 * pad,
          y1 - y0 + 2 * m,
        );
        if (v.score > 0.75) variants.push(v);
      }
    }
    const rank = (v: (typeof variants)[number]) =>
      v.score + 0.08 * variants.filter((a) => a.text === v.text).length;
    const choice = variants.sort((a, b) => rank(b) - rank(a))[0];
    if (choice) out[out.length - 1].push(choice);
    else if (begins || priced) return;
  }
  return out.length === amounts.length ? out : undefined;
}
