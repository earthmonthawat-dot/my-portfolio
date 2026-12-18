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

export async function refine(
  source: HTMLCanvasElement,
  rows: Line[],
  table: boolean,
) {
  model ??= ort.InferenceSession.create("/ocr/th-v5.onnx", {
    executionProviders: ["wasm"],
    logSeverityLevel: 3,
  }).catch((e) => {
    model = undefined;
    throw e;
  });
  const session = await model;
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
