import { useEffect, useRef, useState } from "react";
import { Download, Share2 } from "lucide-react";
import QRCode from "qrcode";
import generatePayload from "promptpay-qr";
import { calculate, cost, money, type Bill } from "./bill";
import s from "./bill.module.css";

async function renderBill(
  canvas: HTMLCanvasElement,
  bill: Bill,
  number: string,
) {
  const { shares, total, discount, vat, service } = calculate(bill);
  const host = bill.people.find((p) => p.id === bill.host);
  const qr = document.createElement("canvas");
  // Group QR has no amount. Each member enters their own share.
  if (number)
    await QRCode.toCanvas(qr, generatePayload(number, {}), {
      scale: 9,
      margin: 4,
      errorCorrectionLevel: "M",
    });
  const ctx = canvas.getContext("2d")!;
  const ink = "#172f33",
    teal = "#10685c",
    muted = "#53686b";
  const font = (size: number, bold = false) =>
    (bold ? "700 " : "400 ") + size + "px Arial, sans-serif";
  const segmenter = new Intl.Segmenter("th", { granularity: "grapheme" });
  function wrap(text: string, width: number, size: number) {
    ctx.font = font(size, true);
    const lines = [""];
    for (const { segment } of segmenter.segment(text)) {
      const last = lines.length - 1;
      if (ctx.measureText(lines[last] + segment).width > width)
        lines.push(segment);
      else lines[last] += segment;
    }
    return lines;
  }
  const title = wrap(bill.restaurant.trim() || "สรุปบิล", 960, 50);
  const people = shares.map((p) => ({
    lines: wrap(p.name, 365, 40),
    amount: money(p.amount),
    status:
      p.id === bill.host
        ? "ออกก่อน"
        : bill.paid.includes(p.id)
          ? "จ่ายแล้ว"
          : p.amount
            ? "ต้องโอน"
            : "–",
  }));
  const items = bill.items.map((i) => ({
    lines: wrap(i.name + " × " + (i.quantity ?? 1), 620, 35),
    amount: money(cost(i)),
  }));
  for (const [name, value] of [
    ["ส่วนลด", -discount],
    ["ค่าบริการ", service],
    ["VAT", vat],
  ] as const)
    if (value) items.push({ lines: [name], amount: money(value) });
  const recipient = wrap(
    host ? "โอนให้ " + host.name : "สแกนเพื่อโอน",
    number ? 490 : 960,
    42,
  );
  const payment = number
    ? Math.max(qr.width + 48, recipient.length * 58 + 196)
    : host
      ? recipient.length * 58 + 44
      : 0;
  const header = title.length * 68 + 202;
  const height =
    header +
    payment +
    200 +
    people.reduce((n, p) => n + 56 * p.lines.length + 34, 0) +
    items.reduce((n, i) => n + 48 * i.lines.length + 20, 0);
  const scale = Math.min(1, 12000 / height);
  if (scale < 0.5) throw Error("Bill too large");
  canvas.width = Math.ceil(1080 * scale);
  canvas.height = Math.ceil(height * scale);
  ctx.scale(scale, scale);
  function rect(y: number, h: number, color: string) {
    ctx.fillStyle = color;
    ctx.fillRect(0, y, 1080, h);
  }
  function text(
    value: string,
    x: number,
    y: number,
    size: number,
    color = ink,
    bold = false,
    right = false,
    max = 960,
  ) {
    ctx.fillStyle = color;
    ctx.font = font(size, bold);
    ctx.textAlign = right ? "right" : "left";
    ctx.textBaseline = "middle";
    ctx.fillText(value, x, y, max);
  }
  rect(0, height, "white");
  rect(0, header, "#104d47");
  let y = 64;
  for (const line of title) {
    text(line, 60, y, 50, "white", true);
    y += 68;
  }
  text("ยอดรวมสุทธิ", 60, y + 5, 34, "#c4eee0");
  text(money(total), 1020, y + 39, 74, "white", true, true, 660);
  text(
    people.length + " คน  •  " + bill.items.length + " รายการ",
    60,
    y + 59,
    33,
    "white",
  );
  y = header;
  if (payment) {
    rect(y, payment, "#e4f4ed");
    const center = y + payment / 2;
    let top = center - (recipient.length - 1) * 29 - (number ? 62 : 0);
    for (const line of recipient) {
      text(line, 60, top, 42, teal, true);
      top += 58;
    }
    if (number) {
      text("พร้อมเพย์  •••• " + number.slice(-4), 60, top + 8, 34, ink);
      text("กรอกยอดตามชื่อของคุณ", 60, top + 66, 34, muted);
      ctx.drawImage(qr, 1020 - qr.width, Math.round(center - qr.height / 2));
    }
    y += payment;
  }
  text("ยอดรายคน", 60, y + 54, 40, teal, true);
  y += 97;
  for (const p of people) {
    rect(y, 2, "#dce7e5");
    text(
      p.status,
      606,
      y + 45,
      32,
      p.status === "จ่ายแล้ว" ? teal : muted,
      false,
      true,
      165,
    );
    text(p.amount, 1020, y + 45, 43, ink, true, true, 380);
    for (const line of p.lines) {
      text(line, 60, y + 45, 40, ink, true);
      y += 56;
    }
    y += 34;
  }
  rect(y, 86, "#eff5f4");
  text("รายละเอียดบิล", 60, y + 43, 38, teal, true);
  y += 86;
  for (const item of items) {
    text(item.amount, 1020, y + 35, 35, ink, false, true, 320);
    for (const line of item.lines) {
      text(line, 60, y + 35, 35, muted);
      y += 48;
    }
    y += 20;
  }
  return new Promise<File>((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(new File([blob], "bill.png", { type: "image/png" }))
          : reject(),
      "image/png",
    ),
  );
}

export default function BillImage({
  bill,
  number,
}: {
  bill: Bill;
  number: string;
}) {
  const preview = useRef<HTMLCanvasElement>(null);
  const [file, setFile] = useState<File>();
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    renderBill(preview.current!, bill, number)
      .then((f) => {
        if (active) setFile(f);
      })
      .catch(() => {
        if (active) setError("สร้างภาพไม่ได้ กรุณาตรวจสอบข้อมูลบิล");
      });
    return () => {
      active = false;
    };
  }, [bill, number]);
  function download() {
    if (!file) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
  async function send() {
    if (!file) return;
    try {
      await navigator.share({ files: [file] });
    } catch (e) {
      if ((e as Error).name !== "AbortError")
        setError("แชร์ไม่ได้ กรุณาบันทึกภาพแล้วส่งในแชต");
    }
  }
  return (
    <>
      <div className={s.actions}>
        {file &&
          typeof navigator.share === "function" &&
          navigator.canShare?.({ files: [file] }) && (
            <button className={s.primary} onClick={send}>
              <Share2 />
              แชร์รูปภาพ
            </button>
          )}
        <button className={s.primary} disabled={!file} onClick={download}>
          <Download />
          บันทึก PNG
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <canvas
        ref={preview}
        aria-label="ตัวอย่างภาพบิล"
        style={{ width: "100%", height: "auto", borderRadius: 14 }}
      />
    </>
  );
}
