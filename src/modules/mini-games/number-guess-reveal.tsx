import { avatar } from "./guess-controls";
import type { PickNumber } from "@/lib/guess-rules";
import styles from "./number-guess-stage.module.css";

export default function NumberGuessReveal({ answer, guesses }: { answer: number; guesses: (PickNumber & { id: string })[] }) {
  const position = (value: number) => `${((value - 1) / 99) * 100}%`;
  const uniqueGuesses = Array.from(new Set(guesses.flatMap(g => g.power === "pair" ? [g.value, g.extra!] : [g.value])));
  return (
    <div className={`grid gap-4 text-center ${styles.reveal}`}>
      <div className={`font-black ${styles.answer}`}>{answer}</div>
      <figure aria-label="เส้นตัวเลขจาก 1 ถึง 100" className="m-0 rounded-2xl border border-[var(--border)] bg-[var(--background)] px-6 py-4">
        <div aria-hidden="true" className="relative mx-2 mt-9 h-2 rounded-full bg-[var(--border)]">
          {guesses.map(g => {
            const best = g.extra && Math.abs(g.extra - answer) < Math.abs(g.value - answer) ? g.extra : g.value;
            return <b key={g.id} className={styles.runner} style={{ left: position(best) }}>{avatar(g.id)}</b>;
          })}
          {uniqueGuesses.map((value) => (
            <span key={value} style={{ left: position(value) }}
              className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--success)]" />
          ))}
          <span style={{ left: position(answer) }}
            className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[var(--background)] bg-[var(--warning)]" />
          {uniqueGuesses.includes(answer) && (
            <span style={{ left: position(answer) }}
              className="absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--success)]" />
          )}
        </div>
        <div aria-hidden="true" className="mt-3 flex justify-between font-mono text-xs text-[var(--muted)]"><span>1</span><span>100</span></div>
        <figcaption className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm text-[var(--muted)]">
          <span><span aria-hidden="true" className="mr-1 text-[var(--warning)]">●</span>เลขเฉลย {answer}</span>
          <span><span aria-hidden="true" className="mr-1 text-[var(--success)]">●</span>{uniqueGuesses.length ? "คำทายของผู้เล่น" : "ไม่มีคำทาย"}</span>
        </figcaption>
      </figure>
    </div>
  );
}
