"use client";

import Link from "next/link";
import { authorization } from "@/lib/session";
import { useAccount,useVisitorName } from "@/components/atoms/VisitorGate";
import { ArrowLeft, Infinity, LogIn, Plus, Timer, Trophy, UserRound } from "lucide-react";
import NumberGuessInvite from "./number-guess-invite";
import NumberGuessReveal from "./number-guess-reveal";
import styles from "./number-guess-stage.module.css";
import { useEffect, useState, type FormEvent } from "react";
import type { LiveQuestion, LiveSession, LiveView } from "@/lib/number-guess-live";

import { SideQuest, RoundBadge, QuestResult, avatar, Controls, Party, pickLabel, Rules } from "./guess-controls";
import type { Parity, PickNumber } from "@/lib/guess-rules";

const endpoint = "/api/number-guess/live";
const storageKey = "number-guess-live-session";
const inputStyle = styles.liveInput;
const primary = styles.livePrimary;
const secondary = styles.liveSecondary;
const panel = styles.entryCard;

class LiveRequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function request<GameResponse>(payload: object, signal?: AbortSignal): Promise<GameResponse> {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...await authorization() },
    body: JSON.stringify(payload),
    signal,
  });
  const data = await response.json();
  if (!response.ok) throw new LiveRequestError(data.error ?? "ติดต่อห้องไม่ได้", response.status);
  return data;
}

function messageFor(error: unknown) {
  return error instanceof LiveRequestError ? error.message : "เชื่อมต่อไม่ได้ กรุณาลองอีกครั้ง";
}

export default function LiveNumberGuess({ initialCode }: { initialCode: string }) {
  const [setup, setSetup] = useState<"join" | "host">("join");
  const [code, setCode] = useState(initialCode);
  const name = useVisitorName();
  const {user}=useAccount();
  const [questions, setQuestions] = useState(() =>
    Array.from({ length: 3 }, () => ({ prompt: "", answer: "", seconds: "15" })),
  );
  const [session, setSession] = useState<LiveSession | null>(null);
  const [view, setView] = useState<LiveView | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [connectionError, setConnectionError] = useState("");

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? "null") as LiveSession | null;
        if (saved?.code && saved.token && (!initialCode || saved.code === initialCode)) setSession(saved);
      } catch {
        // A blocked or invalid browser session can start from the join form.
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [initialCode]);

  useEffect(() => {
    if (!session) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const refresh = async () => {
      try {
        const state = await request<LiveView>({ ...session, action: "state" }, controller.signal);
        if (controller.signal.aborted) return;
        setView(old => old && old.serverTime > state.serverTime ? old : state);
        setConnectionError("");
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error instanceof LiveRequestError && [403, 404].includes(error.status)) {
          sessionStorage.removeItem(storageKey);
          setSession(null);
          setView(null);
          setError(error.message);
          return;
        }
        setConnectionError(messageFor(error));
      }
      timer = setTimeout(refresh, 750);
    };
    void refresh();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [session]);

  async function enterRoom(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const roomQuestions: LiveQuestion[] = questions.map(({ prompt, answer, seconds }) => ({
        prompt, answer: Number(answer), seconds: Number(seconds),
      }));
      const joined = await request<LiveSession>(setup === "host"
        ? { action: "create", questions: roomQuestions }
        : { action: "join", code, name });
      sessionStorage.setItem(storageKey, JSON.stringify(joined));
      window.history.replaceState(null, "", `?room=${joined.code}`);
      setCode(joined.code);
      setSession(joined);
    } catch (error) {
      setError(messageFor(error));
    } finally {
      setBusy(false);
    }
  }

  async function play(action: "advance" | "guess" | "react" | "parity", guess?: PickNumber, emoji?: string, parity?: Parity) {
    if (!view || !session) return;
    setBusy(true);
    setError("");
    try {
      const state = await request<LiveView>({ ...session, action, round: view.round, guess, emoji, parity });
      setView(old => old && old.serverTime > state.serverTime ? old : state);
    } catch (error) {
      setError(messageFor(error));
    } finally {
      setBusy(false);
    }
  }

  function leave() {
    sessionStorage.removeItem(storageKey);
    window.history.replaceState(null, "", window.location.pathname);
    setSession(null);
    setView(null);
    setCode("");

    setError("");
    setConnectionError("");
  }

  const secondsLeft = view?.deadline == null
    ? 0
    : Math.max(0, Math.ceil((view.deadline - view.serverTime) / 1000));

  const me = view?.players.find(p => p.id === view.playerId);
  const roundPoints = new Map(view?.results.map((result) => [result.id, result.points]));
  const previousScore = (player: LiveView["players"][number]) =>
    player.score - (roundPoints.get(player.id) ?? 0);

  return (
    <main className={`min-h-screen px-4 py-6 sm:px-6 ${styles.stage} ${styles.live}`}>
      <div className="mx-auto w-full max-w-3xl">
        <nav className={styles.gameNav} aria-label="เมนูเกม">
          <Link href="/mini-games/number-guess/modes" className={styles.gameBack}>
            <ArrowLeft size={18} aria-hidden="true" /> เลือกโหมด
          </Link>
          <Link href="/mini-games/number-guess" className={styles.switchMode}>
            <Infinity size={17} aria-hidden="true" /> เล่นต่อเนื่อง
          </Link>
        </nav>
        <header hidden={view?.phase === "question" || view?.phase === "bonus"} className={`${styles.gameHeader} ${session ? styles.gameHeaderCompact : ""}`}>
          <div className={styles.gameIcon} aria-hidden="true"><Timer size={33} strokeWidth={2.5} /></div>
          <div>
            <h1>ห้องสด 3 ข้อ</h1>
            <p>ทายเลข 1–100 · แข่งจับเวลา</p>
          </div>
        </header>
        {!session && (
          <form className={panel} onSubmit={enterRoom}>
            <div className={styles.entryHeading}>
              <h2>{setup === "host" ? "เตรียมโจทย์" : "เข้าร่วมเล่นเกม"}</h2>
              <span className={styles.playerChip}>
                <UserRound size={16} aria-hidden="true" />
                <span className="truncate">{name}</span>
              </span>
            </div>
            <div className={styles.liveTabs}>
              <button type="button" aria-pressed={setup === "join"} onClick={() => setSetup("join")}>
                <LogIn size={17} aria-hidden="true" /> เข้าร่วมห้อง
              </button>
              {!user ? (
                <Link href="/account">เข้าสู่ระบบเพื่อสร้างห้อง</Link>
              ) : (
                <button type="button" aria-pressed={setup === "host"} onClick={() => setSetup("host")}>
                  <Plus size={17} aria-hidden="true" /> สร้างห้อง
                </button>
              )}
            </div>
            {setup === "join" ? (
              <>
                <label className="grid gap-1 font-semibold">รหัสห้อง
                  <input className={styles.roomInput} placeholder="เช่น 4K7P9A" value={code} onChange={(event) => setCode(event.target.value.toUpperCase())}
                    minLength={6} maxLength={6} autoComplete="off" required />
                </label>
              </>
            ) : questions.map((question, index) => (
              <fieldset key={index} className={styles.questionCard}>
                <legend className={styles.questionLegend}>ข้อ {index + 1}</legend>
                {([
                  { key: "prompt", label: "โจทย์", placeholder: "เช่น ในโหลมีลูกอมกี่เม็ด?" },
                  { key: "answer", label: "เลขเฉลย (1–100)", min: 1, max: 100, placeholder: "1–100" },
                  { key: "seconds", label: "เวลาตอบ (วินาที)", min: 5, max: 60, placeholder: "5–60" },
                ] as const).map((field) => (
                  <label key={field.key} className={`${styles.questionField} ${field.key === "prompt" ? styles.promptField : ""}`}>
                    {field.label}
                    <input className={inputStyle} placeholder={field.placeholder} type={"min" in field ? "number" : "text"}
                      min={"min" in field ? field.min : undefined} max={"max" in field ? field.max : undefined}
                      maxLength={160} required value={question[field.key]}
                      onChange={(event) => setQuestions((current) => current.map((item, position) =>
                        position === index ? { ...item, [field.key]: event.target.value } : item,
                      ))} />
                  </label>
                ))}
              </fieldset>
            ))}
            <button className={primary} disabled={busy}>{setup === "host" ? <Plus size={18} aria-hidden="true" /> : <LogIn size={18} aria-hidden="true" />}{setup === "host" ? "เปิดห้อง 3 ข้อ" : "เข้าห้อง"}</button>
          </form>
        )}

        {session && (
          <section className={panel}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
              <div><div className="text-sm text-[var(--muted)]">รหัสห้อง</div><strong className={`font-mono font-black tracking-widest ${styles.roomCode}`}>{session.code}</strong></div>
              <div className="flex gap-2">
                {view?.host && view.phase === "lobby" && <NumberGuessInvite path="/mini-games/number-guess/live" code={session.code} />}
                <button className={secondary} onClick={leave}>ออกจากหน้าห้อง</button>
              </div>
            </div>

            {view && <Party phase={view.phase} seconds={secondsLeft} reactions={view.reactions ?? []}
              names={new Map(view.players.map(p => [p.id,p.name]))} send={emoji => { if (!busy) void play("react", undefined, emoji); }} />}
            {!view && <p role="status">กำลังโหลดห้อง…</p>}
            {view?.phase === "lobby" && (
              <>
                <h2 className="text-2xl font-bold">{view.host ? "ผู้เล่นในห้อง" : "รอโฮสต์เริ่มเกม"}</h2>
                {view.players.length > 0
                  ? <ul className="flex flex-wrap gap-2">{view.players.map((player) => <li className="rounded-full bg-[var(--surface-soft)] px-4 py-2 font-bold text-[var(--success)]" key={player.id}>{avatar(player.id)} {player.name}</li>)}</ul>
                  : <p>รอผู้เล่นเข้าห้อง</p>}
                {view.host && <button className={primary} disabled={busy || view.players.length === 0} onClick={() => void play("advance")}>เริ่มเกม</button>}
              </>
            )}

            <RoundBadge special={view?.special} />
            {(view?.phase === "question" || view?.phase === "bonus") && (
              <>
                <div className={`flex items-center justify-between font-bold ${secondsLeft <= 5 ? styles.urgent : ""}`}>
                  <span>ข้อ {view.round} / 3 {view.phase === "bonus" && "· 🪙 เวลาโบนัส"}</span>
                  <span className="font-mono text-3xl tabular-nums text-[var(--warning)]">{secondsLeft} วิ</span>
                </div>
                <progress className={styles.progress} aria-label="เวลาที่เหลือ" max={view.duration ?? 1} value={secondsLeft} />
                <h2 className={`break-words py-3 text-center text-3xl font-black sm:text-5xl ${styles.question}`}>{view.prompt}</h2>
                <p role="status">ส่งแล้ว {view.submitted} จาก {view.players.length} คน {view.players.filter(p => view.answered?.includes(p.id)).map(p => avatar(p.id)).join(" ")}</p>
                {!view.host && (view.ownGuess !== null
                  ? <><p className="rounded-xl bg-[var(--success)]/10 p-4 text-center text-xl font-bold text-[var(--success)]">ล็อกคำทาย {pickLabel(view.ownGuess)} แล้ว</p>
                    <SideQuest choice={view.ownGuess.parity} disabled={busy} send={side => void play("parity", undefined, undefined, side)} /></>
                  : view.phase === "bonus" ? <p>หมดเวลาส่งคำทาย · รอเฉลย</p> : me && <Controls live key={view.round} id={me.id} used={me.used} score={me.score} streak={me.streak}
                      disabled={busy || secondsLeft <= 0} submit={pick => void play("guess", pick)} />)}
              </>
            )}

            {view?.phase === "reveal" && view.answer !== null && (
              <>
                <h2 className="text-center text-2xl font-black">เฉลยข้อ {view.round}</h2>
                <NumberGuessReveal answer={view.answer} guesses={view.results} />
                {view.results.length ? <ul className="grid gap-2">
                  {view.results.map((result) => (
                    <li key={result.id} className="flex flex-wrap justify-between gap-2 rounded-xl bg-[var(--surface-soft)] px-4 py-3">
                      <strong>{avatar(result.id)} {view.players.find((player) => player.id === result.id)?.name}</strong>
                      <span>ทาย {pickLabel(result)} · {result.distance === 0 ? "เป๊ะ!" : `ห่าง ${result.distance}`} · <strong className="text-[var(--success)]">+{result.points} แต้ม</strong> {result.bonus > 0 && `(รวมโบนัสเร็ว ${result.bonus})`} {result.combo > 0 && "🔥 รวมคอมโบ 200"}<QuestResult {...result} /></span>
                    </li>
                  ))}
                </ul> : <p>หมดเวลาโดยไม่มีคำทาย</p>}
              </>
            )}

            {(view?.phase === "reveal" || view?.phase === "finished") && (
              <>
                <h2 className="text-2xl font-black">{view.phase === "finished" ? "อันดับสุดท้าย" : "อันดับสะสม"}</h2>
                {view.phase === "finished" && (
                  <div className="grid gap-2 sm:grid-cols-3">
                    {view.players.slice(0, 3).map((player) => {
                      const rank = view.players.findIndex((entry) => entry.score === player.score) + 1;
                      return (
                        <div key={player.id} className="grid justify-items-center gap-2 rounded-2xl border border-[var(--warning)]/40 bg-[var(--warning)]/10 p-4 text-center">
                          <Trophy aria-hidden="true" className="text-[var(--warning)]" />
                          <span className="text-sm text-[var(--warning)]">อันดับ {rank}</span>
                          <strong className="break-all text-lg">{player.name}</strong>
                          <span>{player.score} แต้ม</span>
                        </div>
                      );
                    })}
                  </div>
                )}
                <ol key={view.phase} className={`grid gap-2 ${styles.ranks}`}>
                  {view.players.map((player, index) => {
                    const rank = view.players.findIndex((entry) => entry.score === player.score) + 1;
                    const previousRank = view.players.filter((entry) => previousScore(entry) > previousScore(player)).length + 1;
                    const rankChange = previousRank - rank;
                    const points = roundPoints.get(player.id) ?? 0;
                    return (
                      <li key={player.id} className={`flex justify-between gap-2 rounded-xl px-4 py-3 ${view.phase === "finished" && index < 3 ? "bg-[var(--accent)]/10 font-bold" : "bg-[var(--surface-soft)]"}`}>
                        <span>{rank}. {avatar(player.id)} {player.name}{player.id === view.playerId ? " (คุณ)" : ""}</span>
                        <span className="text-right">
                          <strong>{player.score} แต้ม</strong>
                          {view.phase === "reveal" && (
                            <small className="block text-[var(--muted)]">
                              +{points} รอบนี้{rankChange !== 0 && ` · ${rankChange > 0 ? "ขึ้น" : "ลง"} ${Math.abs(rankChange)} อันดับ`}
                            </small>
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ol>
                {view.phase === "reveal" && (view.host
                  ? <button className={primary} disabled={busy} onClick={() => void play("advance")}>{view.round === 3 ? "ดูผลสุดท้าย" : "ข้อถัดไป"}</button>
                  : <p>รอโฮสต์ดำเนินเกมต่อ</p>)}
              </>
            )}
            <Rules live />
          </section>
        )}
        {(error || connectionError) && <p role="alert" className="mt-4 rounded-xl border border-[var(--warning)] px-4 py-3">{error || connectionError}</p>}
      </div>
    </main>
  );
}
