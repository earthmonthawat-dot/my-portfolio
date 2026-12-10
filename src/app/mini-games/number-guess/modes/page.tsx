import Link from "next/link";
import { Infinity, Timer } from "lucide-react";
import styles from "@/modules/mini-games/number-guess-stage.module.css";

const modes = [
  {
    href: "/mini-games/number-guess",
    title: "เล่นต่อเนื่อง",
    icon: Infinity,
    gameRule: "เฉลยเอง",
    description: "คนตั้งโจทย์เลือกเลขและกดเฉลย เล่นได้เรื่อย ๆ โดยไม่จับเวลา",
  },
  {
    href: "/mini-games/number-guess/live",
    title: "ห้องสด 3 ข้อ",
    icon: Timer,
    gameRule: "จับเวลา",
    description: "โฮสต์เตรียมโจทย์ล่วงหน้า ผู้เล่นตอบแข่งกับเวลาและดูอันดับหลังจบเกม",
  },
];

export default function NumberGuessModesPage() {
  return (
    <main className={`min-h-screen px-4 py-8 text-[var(--foreground)] ${styles.stage}`}>
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="text-sm font-bold text-[var(--muted)]">← หน้าแรก</Link>
        <h1 className="mt-10 text-4xl font-black sm:text-6xl">ทายเลขพร้อมกัน</h1>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {modes.map((mode) => (
            <Link
              key={mode.href}
              href={mode.href}
              className={`rounded-3xl border border-[var(--border)] p-6 transition hover:border-[var(--warning)] sm:p-8 ${styles.modeCard}`}
            >
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <mode.icon aria-hidden="true" className="size-12 text-[var(--warning)]" strokeWidth={1.8} />
                <span className="rounded-full bg-[var(--background)] px-3 py-1 text-sm font-bold text-[var(--warning)]">{mode.gameRule}</span>
              </div>
              <h2 className="text-2xl font-black">{mode.title}</h2>
              <p className="mt-2 leading-relaxed text-[var(--muted)]">{mode.description}</p>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
