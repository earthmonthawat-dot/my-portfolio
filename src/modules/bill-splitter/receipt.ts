import { parseReceipt } from "./bill";
import { PSM, type Worker } from "tesseract.js";
import {
  columnRows,
  receiptChecks,
  tableResult,
  type ScanResult,
} from "./columns";

// Reduce shadows and discard the photographic background before recognition.
async function decode(file: File) {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch (e) {
    if (!/hei[cf]/i.test(file.type + file.name)) throw e;
    const { heicTo } = await import("heic-to");
    bitmap = await heicTo({ blob: file, type: "bitmap" });
  }
  return bitmap;
}
export async function prepare(file: File) {
  const bitmap = await decode(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 3000 / Math.max(bitmap.width, bitmap.height));
  const w = (canvas.width = Math.round(bitmap.width * scale)),
    h = (canvas.height = Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0, w, h);
  const color = document.createElement("canvas");
  color.width = w;
  color.height = h;
  color.getContext("2d")!.drawImage(canvas, 0, 0);
  bitmap.close();
  const frame = ctx.getImageData(0, 0, w, h),
    pixels = frame.data;
  const stride = w + 1,
    sum = new Uint32Array(stride * (h + 1));
  for (let y = 0; y < h; y++) {
    let line = 0;
    for (let x = 0; x < w; x++) {
      line += pixels[(y * w + x) * 4];
      sum[(y + 1) * stride + x + 1] = line + sum[y * stride + x + 1];
    }
  }
  const rows = new Uint32Array(h),
    cols = new Uint32Array(w);
  for (let y = 0; y < h; y++) {
    const t = Math.max(0, y - 32),
      b = Math.min(h, y + 33);
    for (let x = 0; x < w; x++) {
      const l = Math.max(0, x - 32),
        r = Math.min(w, x + 33);
      const mean =
        (sum[b * stride + r] -
          sum[t * stride + r] -
          sum[b * stride + l] +
          sum[t * stride + l]) /
        ((r - l) * (b - t));
      const i = 4 * (y * w + x);
      const ink =
        mean > 82 && pixels[i] < mean * 0.71 && pixels[i] - pixels[i + 2] < 45;

      pixels[i] = pixels[i + 1] = pixels[i + 2] = ink ? 0 : 255;
    }
  }
  // Eliminate long paper edges and speckles using connected components.
  const queue = new Int32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (pixels[4 * i] !== 0) continue;
    let end = 1,
      x0 = w,
      x1 = 0,
      y0 = h,
      y1 = 0;
    queue[0] = i;
    pixels[4 * i] = 1;
    for (let k = 0; k < end; k++) {
      const j = queue[k],
        x = j % w,
        y = Math.floor(j / w);
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
      for (const n of [j - 1, j + 1, j - w, j + w]) {
        if (pixels[4 * n] === 0) {
          pixels[4 * n] = 1;
          queue[end++] = n;
        }
      }
    }
    const keep =
      end > 10 &&
      y1 - y0 < Math.max(95, h * 0.055) &&
      x1 - x0 < w * 0.4 &&
      y1 - y0 > 2;
    for (let k = 0; k < end; k++) {
      const j = queue[k];
      if (keep) {
        rows[Math.floor(j / w)]++;
        cols[j % w]++;
      } else pixels[4 * j] = pixels[4 * j + 1] = pixels[4 * j + 2] = 255;
    }
  }
  ctx.putImageData(frame, 0, 0);
  const bounds = (v: Uint32Array) => {
    const limit = Math.max(...v) * 0.18;
    return [
      Math.max(0, v.findIndex((n) => n > limit) - 25),
      Math.min(v.length, v.findLastIndex((n) => n > limit) + 26),
    ];
  };
  const [left, right] = bounds(cols),
    [top, bottom] = bounds(rows);
  const output = document.createElement("canvas");
  output.width = right - left;
  output.height = bottom - top;
  const c = output.getContext("2d")!;
  c.fillStyle = "white";
  c.fillRect(0, 0, output.width, output.height);
  let best = 0,
    angle = 0;
  for (let a = -0.12; a < 0.121; a += 0.005) {
    const bins = new Uint32Array(h + w);
    for (let y = top; y < bottom; y += 2)
      for (let x = left; x < right; x += 2) {
        if (pixels[4 * (y * w + x)] < 10) bins[Math.round(y + w / 2 - a * x)]++;
      }
    const score = bins.reduce((s, n) => s + n * n, 0);
    if (score > best) {
      best = score;
      angle = a;
    }
  }
  c.translate(output.width / 2, output.height / 2);
  c.rotate(-angle);
  c.drawImage(canvas, -(left + right) / 2, -(top + bottom) / 2);
  const original = document.createElement("canvas");
  original.width = output.width;
  original.height = output.height;
  const rgb = original.getContext("2d")!;
  rgb.setTransform(c.getTransform());
  rgb.drawImage(color, -(left + right) / 2, -(top + bottom) / 2);
  return { output, file, original };
}

// A thermal printer can center the price vertically beside multiple lines
// of modifiers. Keep a quantity-prefixed name until the next amount.
function lines(text: string) {
  let pending = "";
  const result: { label: string; amount: string }[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.replace(/^[|,.!'"\s]+/, "").trim();
    if (
      /^(?:จำนวน|จํานวน|ปัดเศษ|ยอดรวม|รวมทั้ง|grand total|subtotal|total\b)/i.test(
        line,
      ) &&
      result.length
    )
      break;
    const amount = line.match(/\s+฿?([\d,]+\.\d{2})(?:\s*[|)])?$/);
    if (!amount) {
      if (/^(?:[1-9]\d?\s*[xX×%ม.]|[Ii]x)\s*\S/.test(line)) pending = line;
      continue;
    }
    const name = line.slice(0, amount.index).trim();
    const label = /^\d+\s*[x×]/i.test(name) ? name : pending || name;
    pending = "";
    if (parseReceipt(label + " " + amount[1]).length)
      result.push({ label, amount: amount[1] });
  }
  return result;
}

function cleanLabel(label: string) {
  return label
    .replace(/^(?:[Ii]x|[1-9]\d{0,2}\s*[x×])\s+/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

// Preserve grayscale antialiasing on small characters instead of binarizing
// them. Estimate the paper brightness locally to compensate for shadows.
function enhanceTable(bitmap: ImageBitmap) {
  const ratio = Math.min(1, 3000 / Math.max(bitmap.width, bitmap.height));
  const original = document.createElement("canvas");
  const width = (original.width = Math.round(bitmap.width * ratio)),
    height = (original.height = Math.round(bitmap.height * ratio));
  const ctx = original.getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0, width, height);
  const frame = ctx.getImageData(0, 0, width, height),
    pixels = frame.data;
  ctx.filter = "blur(14px)";
  ctx.drawImage(bitmap, 0, 0, width, height);
  const mean = ctx.getImageData(0, 0, width, height).data;
  for (let i = 0; i < pixels.length; i += 4) {
    const value =
      mean[i] > 95 && pixels[i] - pixels[i + 2] < 55
        ? 255 + (pixels[i] - mean[i] * 0.89) * 2.5
        : 255;
    pixels[i] = pixels[i + 1] = pixels[i + 2] = value;
  }
  ctx.putImageData(frame, 0, 0);
  const scale = Math.min(1.9, 3500 / Math.max(width, height));
  const enlarged = document.createElement("canvas");
  enlarged.width = width * scale;
  enlarged.height = height * scale;
  enlarged
    .getContext("2d")!
    .drawImage(original, 0, 0, enlarged.width, enlarged.height);
  return { enlarged, scale: scale * ratio };
}

// Short Thai modifiers sometimes appear as isolated Latin letters when the
// English model reads the table. Revisit only those lines in the original.
async function readColumns(worker: Worker, file: File) {
  await worker.reinitialize("eng+tha");
  await worker.setParameters({
    tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
    preserve_interword_spaces: "1",
  });
  const bitmap = await decode(file);
  try {
    const { enlarged, scale } = enhanceTable(bitmap);
    const { data } = await worker.recognize(
      enlarged,
      {},
      { text: true, blocks: true },
    );
    const rows =
      data.blocks?.flatMap((b) => b.paragraphs.flatMap((p) => p.lines)) ?? [];
    const pic = document.createElement("canvas");
    pic.width = enlarged.width;
    pic.height = enlarged.height;
    pic.getContext("2d")!.drawImage(bitmap, 0, 0, pic.width, pic.height);
    await refineNames(pic, rows, true);
    const suspects = rows
      .filter(
        (line, i) =>
          i > 0 &&
          /^[a-z]{1,4}$/.test(line.text.trim()) &&
          /[ก-ฮ].*\d[.,]\d{2}/.test(rows[i - 1].text),
      )
      .slice(0, 5);
    if (!suspects.length)
      return tableResult(
        rows.map((row) => row.text.trim()).join("\n") || data.text,
      );
    await worker.reinitialize("tha");
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_LINE });
    const zoom = 2.5,
      margin = 14;
    for (const row of suspects) {
      const { x0, y0, x1, y1 } = row.bbox;
      const crop = document.createElement("canvas");
      crop.width = ((x1 - x0) * zoom) / scale + 2 * margin;
      crop.height = ((y1 - y0) * zoom) / scale + 2 * margin;
      crop
        .getContext("2d")!
        .drawImage(
          bitmap,
          margin - (x0 * zoom) / scale,
          margin - (y0 * zoom) / scale,
          bitmap.width * zoom,
          bitmap.height * zoom,
        );
      const { data: option } = await worker.recognize(crop);
      if (option.confidence >= 75 && /^[ก-๙]{2,24}$/.test(option.text.trim()))
        row.text = option.text;
    }
    return tableResult(rows.map((row) => row.text.trim()).join("\n"));
  } finally {
    bitmap.close();
  }
}

async function refineNames(
  image: HTMLCanvasElement,
  rows: import("tesseract.js").Line[],
  table: boolean,
) {
  if (!rows.some((r) => /[ก-๙]/.test(r.text))) return new Map<string, string>();
  try {
    return await (await import("./thai")).refine(image, rows, table);
  } catch {
    // Keep the primary OCR result on devices without WebAssembly SIMD.
    return new Map<string, string>();
  }
}

export async function readReceipt(
  worker: Worker,
  { output: source, file, original }: Awaited<ReturnType<typeof prepare>>,
): Promise<ScanResult> {
  const { data } = await worker.recognize(
    source,
    {},
    { text: true, blocks: true },
  );
  const first = data.text;
  const checks = receiptChecks(first);
  const main = lines(first);
  const initialColumns = columnRows(first);
  const plain = tableResult(first);
  const plainCount = parseReceipt(plain.text).length;
  const initialSum = main.reduce(
    (s, row) => s + Math.round(Number(row.amount.replaceAll(",", "")) * 100),
    0,
  );
  if (
    initialColumns.length >= 2 ||
    (checks.subtotal !== undefined && checks.subtotal !== initialSum)
  ) {
    const table = await readColumns(worker, file);
    const subtotal = checks.subtotal ?? table.subtotal;
    const units = checks.units ?? table.units;
    const rows = parseReceipt(table.text);
    const sum = rows.reduce(
      (s, r) => s + Math.round(r.price * 100) * (r.quantity ?? 1),
      0,
    );
    if (
      rows.length &&
      (sum === subtotal ||
        (initialSum !== subtotal && rows.length >= main.length))
    )
      return { ...table, subtotal, units };
    if (initialColumns.length >= main.length && main.length) {
      const rows =
        data.blocks?.flatMap((b) => b.paragraphs.flatMap((p) => p.lines)) ?? [];
      await refineNames(original, rows, true);
      return {
        ...tableResult(rows.map((row) => row.text.trim()).join("\n") || first),
        subtotal,
        units,
      };
    }
    await worker.reinitialize("tha+eng");
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
  }
  if (
    plainCount &&
    (plainCount > main.length || initialColumns.length > 0 || main.length < 2)
  ) {
    const rows =
      data.blocks?.flatMap((b) => b.paragraphs.flatMap((p) => p.lines)) ?? [];
    await refineNames(original, rows, true);
    return tableResult(rows.map((row) => row.text.trim()).join("\n") || first);
  }
  if (main.length < 2)
    return {
      ...checks,
      text: main.map((r) => r.label + " " + r.amount).join("\n"),
    };
  const rows =
    data.blocks?.flatMap((b) => b.paragraphs.flatMap((p) => p.lines)) ?? [];
  const names = await refineNames(original, rows, false);
  const text = await stackedRows(worker, source, main, names);
  try {
    const groups = await (
      await import("./thai")
    ).stackedLabels(
      original,
      rows,
      main.map((r) => r.amount),
    );
    if (groups) {
      const review: string[] = [];
      const enhanced = text
        .split("\n")
        .map((line, index) => {
          const match = line.match(/^(?:(\d+x) )?(.+) ([\d.,]+)$/);
          const [first, ...details] = groups[index];
          if (!match || !first) return line;
          const [, count, previous, price] = match;
          const name =
            first.score >= 0.77 &&
            /[ก-ฮ]/.test(first.text) &&
            first.text.length >= previous.length * 0.65
              ? first.text
              : previous;
          if (
            name[0] !== previous[0] ||
            first.score < 0.9 ||
            details.some((d) => d.score < 0.9)
          )
            review.push(name);
          return [count, name, ...details.map((d) => d.text), price]
            .filter(Boolean)
            .join(" ");
        })
        .join("\n");
      // The text recognizer must never override amounts or quantities.
      const before = parseReceipt(text),
        after = parseReceipt(enhanced);
      if (
        before.length === after.length &&
        before.every(
          (r, i) =>
            r.price === after[i].price && r.quantity === after[i].quantity,
        )
      )
        return { ...checks, text: enhanced, review };
    }
  } catch {
    /* The original line reader remains available when OCR cannot load. */
  }
  return { ...checks, text };
}

async function stackedRows(
  worker: Worker,
  source: HTMLCanvasElement,
  main: ReturnType<typeof lines>,
  names: Map<string, string>,
) {
  // A second scale can recover compressed quantity prefixes and Thai vowels.
  const small = document.createElement("canvas");
  small.width = source.width * 0.72;
  small.height = source.height * 0.72;
  small.getContext("2d")!.drawImage(source, 0, 0, small.width, small.height);
  const alt = lines((await worker.recognize(small)).data.text);
  return main
    .map(({ label, amount }, index) => {
      const matches = alt.filter((a) => a.amount === amount);
      const occurrence = main
        .slice(0, index)
        .filter((a) => a.amount === amount).length;
      // If only one amount differs between two matching neighbors, the names
      // are still aligned even when a decimal was misread on another row.
      const neighbor = alt.findIndex(
        (a, i) =>
          i > 0 &&
          a.amount === main[index + 1]?.amount &&
          alt[i - 2]?.amount === main[index - 1]?.amount,
      );
      const other =
        matches[occurrence] ?? (neighbor > 0 ? alt[neighbor - 1] : undefined);
      const qty = [label, other?.label ?? ""]
        .map((v) => v.match(/^(\d{1,3})\s*[x×]/i)?.[1])
        .find(Boolean);
      const choices = [label, other?.label ?? ""].map(cleanLabel);
      const score = (v: string) =>
        (v.match(/[\p{L}\p{M}]/gu)?.length ?? 0) -
        (v.match(/[^\p{L}\p{M}\d\s()/-]/gu)?.length ?? 0);
      const name =
        names.get(label) ||
        choices.sort((a, b) => score(b) - score(a))[0] ||
        "ตรวจชื่อรายการ";
      return (qty && Number(qty) > 1 ? qty + "x " : "") + name + " " + amount;
    })
    .join("\n");
}
