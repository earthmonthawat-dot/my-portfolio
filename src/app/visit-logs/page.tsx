"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useAccount } from "@/components/atoms/VisitorGate";
import { authorization } from "@/lib/session";
import { type VisitorProfile } from "@/lib/visitor-profile";

type VisitPage = {
  entries: Array<
    VisitorProfile & { id: string; path: string; timestamp: string }
  >;
  total: number;
};

const date = new Intl.DateTimeFormat("th-TH", {
  dateStyle: "short",
  timeStyle: "medium",
  timeZone: "Asia/Bangkok",
});
const button =
  "rounded-xl border border-[var(--border)] px-4 py-2 font-semibold disabled:opacity-50";

export default function VisitLogsPage() {
  const { user } = useAccount();
  const [secret, setSecret] = useState("");
  const [results, setResults] = useState<VisitPage | null>(null);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load(nextPage: number, deleteId?: string) {
    if (!user?.admin || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/visits", {
        method: "POST",
        headers: {
          ...(await authorization()),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: deleteId ? "delete" : "read",
          id: deleteId,
          secret,
          page: nextPage,
        }),
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) {
        setResults(null);
        setError(data.error ?? "เปิดประวัติไม่สำเร็จ");
        return;
      }
      setResults(data);
      setPage(nextPage);
    } catch {
      setError("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void load(1);
  }

  return (
    <main className="min-h-screen bg-[var(--background)] p-5 text-[var(--foreground)] sm:p-8">
      <div className="mx-auto grid max-w-5xl gap-5">
        <Link href="/" className="justify-self-start font-semibold">
          ← หน้าแรก
        </Link>
        <h1 className="text-3xl font-black">ประวัติการเข้าชม</h1>
        {!user?.admin ? (
          <div className="grid justify-items-start gap-3">
            <p>หน้านี้เปิดให้ผู้ดูแลเท่านั้น</p>
          </div>
        ) : results ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p>ย้อนหลัง 7 วัน · {results.total} รายการ · เวลาไทย</p>
              <button
                className={button}
                disabled={busy}
                onClick={() => void load(1)}
              >
                โหลดล่าสุด
              </button>
            </div>
            {results.entries.length > 0 ? (
              <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[var(--surface-soft)]">
                    <tr>
                      {["เวลา", "ชื่อ", "User ID / Guest ID", "หน้า", "จัดการ"].map(
                        (heading) => (
                          <th key={heading} scope="col" className="px-4 py-3">
                            {heading}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {results.entries.map((entry) => (
                      <tr
                        key={entry.id}
                        className="border-t border-[var(--border)]"
                      >
                        <td className="whitespace-nowrap px-4 py-3">
                          {date.format(new Date(entry.timestamp))}
                        </td>
                        <td className="px-4 py-3">{entry.name}</td>
                        <td className="px-4 py-3 font-mono">
                          {entry.visitorId}
                        </td>
                        <td className="px-4 py-3 font-mono">{entry.path}</td>
                        <td className="px-4 py-3">
                          <button
                            className={button}
                            disabled={busy}
                            aria-label={`ลบประวัติ ${entry.name} ${entry.path}`}
                            onClick={() => {
                              if (
                                !confirm(
                                  `ลบประวัติของ ${entry.name} ที่ ${entry.path} เมื่อ ${date.format(new Date(entry.timestamp))} หรือไม่?`,
                                )
                              )
                                return;
                              void load(
                                results.entries.length === 1 && page > 1
                                  ? page - 1
                                  : page,
                                entry.id,
                              );
                            }}
                          >
                            ลบ
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p>ไม่มีรายการในหน้านี้</p>
            )}
            <div className="flex items-center gap-3">
              <button
                className={button}
                disabled={busy || page === 1}
                onClick={() => void load(page - 1)}
              >
                ก่อนหน้า
              </button>
              <span>หน้า {page}</span>
              <button
                className={button}
                disabled={busy || page * 100 >= results.total}
                onClick={() => void load(page + 1)}
              >
                ถัดไป
              </button>
            </div>
          </>
        ) : (
          <form
            onSubmit={submit}
            className="grid max-w-md gap-3 rounded-xl border border-[var(--border)] p-4"
          >
            <label className="grid gap-2 font-semibold">
              รหัสผ่านผู้ดูแล
              <input
                type="password"
                autoComplete="current-password"
                required
                maxLength={256}
                value={secret}
                onChange={(event) => setSecret(event.target.value)}
                className={button}
              />
            </label>
            <button disabled={busy} className={button}>
              {busy ? "กำลังตรวจสอบ…" : "เปิดประวัติ"}
            </button>
          </form>
        )}
        {error && (
          <p role="alert" className="text-[var(--error)]">
            {error}
          </p>
        )}
      </div>
    </main>
  );
}
