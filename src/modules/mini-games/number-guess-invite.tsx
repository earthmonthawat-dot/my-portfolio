"use client";

import { useId, useRef, useState } from "react";
import { Copy, Download, QrCode } from "lucide-react";
import QRCode from "qrcode";

type Props = {
  path: "/mini-games/number-guess" | "/mini-games/number-guess/live";
  code: string;
  disabled?: boolean;
};

export default function NumberGuessInvite({ path, code, disabled }: Props) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const generation = useRef(0);
  const [url, setUrl] = useState("");
  const [qrImage, setQrImage] = useState("");
  const [status, setStatus] = useState("");
  const isLocal = /^(?:https?:\/\/)(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?\//.test(url);

  async function showInvite() {
    if (!dialog.current || !canvas.current) return;
    const invite = new URL(path, window.location.origin);
    invite.searchParams.set("room", code);
    const currentGeneration = ++generation.current;
    setUrl(invite.href);
    setQrImage("");
    setStatus("");
    dialog.current.showModal();

    try {
      await QRCode.toCanvas(canvas.current, invite.href, { width: 320, margin: 4, errorCorrectionLevel: "M" });
      if (currentGeneration === generation.current) setQrImage(canvas.current.toDataURL("image/png"));
    } catch {
      if (currentGeneration === generation.current) setStatus("สร้าง QR ไม่สำเร็จ ยังใช้ลิงก์เข้าห้องได้");
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("คัดลอกลิงก์แล้ว");
    } catch {
      setStatus("คัดลอกอัตโนมัติไม่ได้ เลือกและคัดลอกจากช่องลิงก์ได้เลย");
    }
  }

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => void showInvite()}
        className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-bold hover:bg-[var(--surface-soft)] disabled:opacity-50"
      >
        <QrCode size={18} aria-hidden="true" /> แชร์ห้อง
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        onClose={() => { generation.current += 1; }}
        className="m-auto max-h-[90dvh] w-[min(92vw,28rem)] overflow-auto rounded-3xl border border-[var(--border)] bg-[var(--surface-raised)] p-5 text-[var(--foreground)] shadow-xl backdrop:bg-slate-950/45 sm:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id={titleId} className="text-xl font-black">แชร์ห้อง {code}</h2>
          <form method="dialog">
            <button className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm font-bold">ปิด</button>
          </form>
        </div>
        <div className="mt-4 grid gap-3">
          <p className="text-sm text-[var(--muted)]">สแกน QR เพื่อเปิดหน้าเข้าร่วมห้อง</p>
          <canvas ref={canvas} role="img" aria-label={`QR Code เข้าห้อง ${code}`}
            className={`mx-auto h-auto w-full max-w-60 rounded-xl border border-[var(--border)] bg-white ${qrImage ? "" : "hidden"}`} />
          {isLocal && (
            <p className="rounded-xl bg-[var(--warning)]/10 px-3 py-2 text-sm">
              QR และลิงก์นี้ใช้ localhost จึงเปิดได้บนเครื่องที่รันเว็บเท่านั้น
            </p>
          )}
          <label className="grid gap-1 text-sm font-semibold">
            ลิงก์เข้าห้อง
            <input readOnly value={url} onFocus={(event) => event.currentTarget.select()}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 font-normal" />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={disabled} onClick={() => void copyLink()}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
              <Copy size={16} aria-hidden="true" /> คัดลอกลิงก์
            </button>
            {qrImage && !disabled && (
              <a href={qrImage} download={`number-guess-${code}.png`}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-bold hover:bg-[var(--surface-soft)]">
                <Download size={16} aria-hidden="true" /> ดาวน์โหลด QR
              </a>
            )}
          </div>
          {status && <p role="status" className="text-sm text-[var(--muted)]">{status}</p>}
        </div>
      </dialog>
    </>
  );
}
