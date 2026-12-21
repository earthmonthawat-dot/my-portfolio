"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./crocodile.module.css";
import {
  ArrowLeft,
  RotateCcw,
  Settings,
  UserRoundPlus,
  X,
  Check,
  Zap,
  Volume2,
  VolumeX,
} from "lucide-react";

import { useRouter } from "next/navigation";
import { useVisitorName } from "@/components/atoms/VisitorGate";

const randomChance = (chance: number) => {
  const bytes = new Uint32Array(1);
  window.crypto.getRandomValues(bytes);
  return bytes[0] / 4294967296 < chance;
};

const DEFAULT_TOOTH_COUNT = 10;
const DEFAULT_TRAP_COUNT = 1;

function chooseTrapTeeth(toothCount: number, trapCount: number, fixedTooth?: number) {
  const available = Array.from({ length: toothCount }, (_, index) => index);
  const traps: number[] = [];
  if (fixedTooth !== undefined) {
    traps.push(...available.splice(fixedTooth, 1));
  }
  while (traps.length < trapCount) {
    const index = Math.floor(Math.random() * available.length);
    traps.push(...available.splice(index, 1));
  }
  return traps;
}

const playSound = (bite: boolean) => {
  const AudioContextClass =
    window.AudioContext ||
    (window as typeof window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioContextClass) return;
  const context = new AudioContextClass();
  const start =
    context.currentTime +
    (bite && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 0.19
      : 0);
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const duration = bite ? 0.18 : 0.08;
  oscillator.type = bite ? "triangle" : "square";
  oscillator.frequency.setValueAtTime(bite ? 230 : 320, start);
  if (bite) {
    oscillator.frequency.exponentialRampToValueAtTime(58, start + 0.1);
    // A short crack over the lower jaw thump.
    const buffer = context.createBuffer(
      1,
      Math.floor(context.sampleRate * 0.065),
      context.sampleRate,
    );
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] =
        (Math.random() * 2 - 1) * Math.exp((-6 * i) / data.length) * 0.28;
    }
    const click = context.createBufferSource();
    click.buffer = buffer;
    click.connect(context.destination);
    click.start(start);
  }
  gain.gain.setValueAtTime(bite ? 0.38 : 0.08, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.onended = () => void context.close();
  oscillator.start(start);
  oscillator.stop(start + duration);
};

export default function CrocodileDentistPage() {
  const router = useRouter();
  const visitorName = useVisitorName();
  const [toothCount, setToothCount] = useState(DEFAULT_TOOTH_COUNT);
  const [trapTeeth, setTrapTeeth] = useState(() =>
    chooseTrapTeeth(DEFAULT_TOOTH_COUNT, DEFAULT_TRAP_COUNT),
  );
  const [pressed, setPressed] = useState<number[]>([]);
  const [bittenBy, setBittenBy] = useState("");
  const [player, setPlayer] = useState("");
  const [players, setPlayers] = useState<string[]>(() =>
    visitorName ? [visitorName] : [],
  );
  const [instantSnap, setInstantSnap] = useState(false);
  const settings = useRef<HTMLDialogElement>(null);
  const [restarting, setRestarting] = useState(false);
  const [round, setRound] = useState(0);
  const [bite, setBite] = useState<number | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [customTrap, setCustomTrap] = useState("");
  const gameOver = Boolean(bittenBy);
  const nextPlayer = players.length
    ? players[pressed.length % players.length]
    : "ผู้เล่นคนถัดไป";

  useEffect(() => {
    if (!restarting) return;
    const timer = window.setTimeout(() => setRestarting(false), 950);
    return () => window.clearTimeout(timer);
  }, [restarting]);

  const reset = (count = toothCount, traps = Math.min(trapTeeth.length, count)) => {
    const fixedTooth = customTrap
      ? Math.min(Math.max(Math.floor(Number(customTrap)) - 1, 0), count - 1)
      : undefined;
    setTrapTeeth(chooseTrapTeeth(count, traps, fixedTooth));
    setPressed([]);
    setBittenBy("");
    setBite(null);
    setRestarting(false);
  };

  const restartRound = () => {
    if (restarting) return;
    reset();
    setRound((previous) => previous + 1);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setRestarting(true);
    }
    if (soundEnabled) playSound(true);
  };

  const addPlayer = () => {
    const name = player.trim();
    if (!name || players.includes(name)) return;
    setPlayers((current) => [...current, name]);
    setPlayer("");
  };

  const pressTooth = (tooth: number) => {
    if (gameOver || restarting || pressed.includes(tooth)) return;
    if (trapTeeth.includes(tooth) || (instantSnap && randomChance(0.2))) {
      setBite(tooth);
      setBittenBy(nextPlayer);
      if (soundEnabled) playSound(true);
      return;
    }
    setPressed((current) => [...current, tooth]);
    if (soundEnabled) playSound(false);
  };

  const remaining = toothCount - pressed.length - Number(gameOver);
  const active = players.length ? pressed.length % players.length : 0;
  const who = gameOver ? bittenBy : nextPlayer;

  return (
    <main className={styles.scene}>
      <div className={styles.landscape} aria-hidden="true" />
      <nav className={styles.nav}>
        <button onClick={() => router.push("/mini-games")} aria-label="กลับ">
          <ArrowLeft />
        </button>
        <button
          aria-label="เปิดปิดเสียง"
          aria-pressed={soundEnabled}
          onClick={() => setSoundEnabled(!soundEnabled)}
        >
          {soundEnabled ? <Volume2 /> : <VolumeX />}
        </button>
        <button
          aria-label="เปิดการตั้งค่า"
          onClick={() => settings.current?.showModal()}
        >
          <Settings />
        </button>
      </nav>
      <section className={styles.game}>
        <h1>
          จระเข้<em>งับนิ้ว!</em>
        </h1>
        <p>ผลัดกันกดฟันทีละซี่ ใครโดนงับต้องดื่ม</p>
        <div
          key={round}
          className={styles.croc}
          data-bitten={gameOver}
          data-restarting={restarting}
        >
          <div className={styles.head}>
            <div className={styles.eyes} aria-hidden="true">
              <i />
              <i />
            </div>
            <div className={styles.mouth}>
              <div className={styles.tongue} />
              {[0, 1].map((row) => (
                <div key={row} className={styles.row}>
                  {Array.from({ length: toothCount / 2 }, (_, i) => {
                    const tooth = (row * toothCount) / 2 + i;
                    const safe = pressed.includes(tooth);
                    return (
                      <button
                        key={tooth}
                        aria-label={`ฟันซี่ที่ ${tooth + 1}`}
                        disabled={gameOver || restarting || safe}
                        data-safe={safe}
                        data-hit={bite === tooth}
                        onClick={() => pressTooth(tooth)}
                      >
                        {safe && <Check size={16} />}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          {gameOver && <strong className={styles.bang}>งับ!</strong>}
        </div>
        <div className={styles.console} data-over={gameOver}>
          <div className={styles.turn} role="status">
            <span className={styles.avatar}>{active + 1}</span>
            <div>
              <small>{gameOver ? "โดนงับแล้ว! ดื่มเลย" : "ถึงตาของ"}</small>
              <strong>{who}</strong>
            </div>
            <div className={styles.counter}>
              <small>{gameOver ? "ซี่ที่งับ" : "ฟันที่เหลือ"}</small>
              <strong>
                {bite !== null ? bite + 1 : remaining}
                {!gameOver && <small> / {toothCount}</small>}
              </strong>
            </div>
          </div>
          <div className={styles.track}>
            <div style={{ width: `${(100 * remaining) / toothCount}%` }} />
          </div>
          <div className={styles.roundInfo}>
            ฟันผุรอบนี้ <strong>{trapTeeth.length} ซี่</strong>
          </div>
          {instantSnap && (
            <small className={styles.risk}>
              <Zap size={15} /> สุ่มงับทันที 20%
            </small>
          )}
          <div className={styles.actions}>
            <button onClick={() => settings.current?.showModal()}>
              <UserRoundPlus size={19} /> ผู้เล่น ({players.length})
            </button>
            <button onClick={restartRound} disabled={restarting}>
              <RotateCcw size={18} /> {gameOver ? "เล่นอีกครั้ง" : "เริ่มใหม่"}
            </button>
          </div>
        </div>
      </section>
      <dialog
        className={styles.settings}
        ref={settings}
        aria-labelledby="settings-title"
      >
        <header>
          <h2 id="settings-title">ตั้งค่าเกม</h2>
          <button aria-label="ปิด" onClick={() => settings.current?.close()}>
            <X />
          </button>
        </header>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addPlayer();
          }}
        >
          <input
            aria-label="ชื่อผู้เล่น"
            placeholder="ชื่อผู้เล่น"
            value={player}
            onChange={(e) => setPlayer(e.target.value)}
          />
          <button disabled={!player.trim() || players.includes(player.trim())}>
            เพิ่มผู้เล่น
          </button>
        </form>
        <ol>
          {players.map((name, i) => (
            <li key={name}>
              {i + 1}. {name}
            </li>
          ))}
        </ol>
        <label>
          จำนวนฟัน
          <select
            aria-label="จำนวนฟัน"
            value={toothCount}
            onChange={(e) => {
              const count = Number(e.target.value);
              setToothCount(count);
              if (Number(customTrap) > count) setCustomTrap(String(count));
              reset(count);
            }}
          >
            {[8, 10, 12, 16, 20].map((count) => (
              <option key={count} value={count}>
                {count} ซี่
              </option>
            ))}
          </select>
        </label>
        <label>
          จำนวนฟันผุ
          <select
            aria-label="จำนวนฟันผุ"
            value={trapTeeth.length}
            onChange={(e) => reset(toothCount, Number(e.target.value))}
          >
            {Array.from({ length: toothCount }, (_, index) => index + 1).map((count) => (
              <option key={count} value={count}>{count} ซี่</option>
            ))}
          </select>
        </label>
        <label>
          สุ่มงับทันที 20%{" "}
          <input
            type="checkbox"
            checked={instantSnap}
            onChange={(e) => setInstantSnap(e.target.checked)}
          />
        </label>
        <label>
          กำหนดตำแหน่งฟันผุ 1 ซี่ (รอบถัดไป)
          <input
            type="number"
            min={1}
            max={toothCount}
            placeholder="สุ่ม"
            value={customTrap}
            onChange={(e) =>
              setCustomTrap(
                e.target.value
                  ? String(
                      Math.max(
                        1,
                        Math.min(
                          toothCount,
                          Math.floor(Number(e.target.value)),
                        ),
                      ),
                    )
                  : "",
              )
            }
          />
        </label>
        <small>เปลี่ยนจำนวนฟันหรือฟันผุจะเริ่มรอบใหม่ทันที</small>
        <button
          className={styles.done}
          onClick={() => settings.current?.close()}
        >
          กลับไปที่เกม
        </button>
      </dialog>
    </main>
  );
}
