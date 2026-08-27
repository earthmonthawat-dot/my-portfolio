"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft, Dices, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "antd";

type DiceCount = 2 | 3;
const randomInt = (max: number) => {
  const bytes = new Uint32Array(1);
  window.crypto.getRandomValues(bytes);
  return bytes[0] % max;
};

function DiceFace({ value }: { value: number }) {
  const positions: Record<number, number[]> = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };
  return (
    <div className="grid h-full w-full grid-cols-3 grid-rows-3 gap-1 p-3">
      {Array.from({ length: 9 }, (_, index) => (
        <span
          key={index}
          className={`rounded-full ${positions[value].includes(index) ? (value === 1 ? "bg-red-500 shadow-[0_0_10px_#ef4444]" : "bg-zinc-900") : "bg-transparent"}`}
        />
      ))}
    </div>
  );
}

export default function DiceGuessPage() {
  const router = useRouter();
  const [diceCount, setDiceCount] = useState<DiceCount>(3);
  const [dice, setDice] = useState<number[]>([1, 1, 1]);
  const [rolling, setRolling] = useState(false);
  const [rollCount, setRollCount] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const total = dice.reduce((sum, value) => sum + value, 0);

  const playRollSound = () => {
    if (!soundEnabled) return;
    const AudioContextClass =
      window.AudioContext ||
      (window as typeof window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "triangle";
    oscillator.frequency.value = 180;
    gain.gain.setValueAtTime(0.08, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.25);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.25);
  };

  const reset = () => {
    setDice(Array(diceCount).fill(1));
    setRollCount(0);
  };

  const changeDiceCount = () => {
    const nextCount: DiceCount = diceCount === 2 ? 3 : 2;
    setDiceCount(nextCount);
    setDice(Array(nextCount).fill(1));
    setRollCount(0);
  };

  const roll = () => {
    if (rolling) return;
    setRolling(true);
    playRollSound();
    window.setTimeout(() => {
      const nextDice = Array.from(
        { length: diceCount },
        () => randomInt(6) + 1,
      );
      setDice(nextDice);
      setRollCount((count) => count + 1);
      setRolling(false);
    }, 900);
  };
  const [diceValue, setDiceValue] = useState(1);
  const [isRolling, setIsRolling] = useState(false);

  const rollDice = () => {
    if (isRolling) return;
    setIsRolling(true);

    // สุ่มเลข 1-6
    const newValue = Math.floor(Math.random() * 6) + 1;

    setTimeout(() => {
      setDiceValue(newValue);
      setIsRolling(false);
    }, 1000); // ระยะเวลาแอนิเมชัน 1 วินาที
  };

  return (
    <main className="grid min-h-screen w-screen grid-rows-[auto_1fr] overflow-x-hidden bg-[radial-gradient(circle_at_50%_20%,#172554_0%,#09090b_58%,#020617_100%)] text-slate-50 select-none touch-none">
      {/* 🟢 HEADER */}
      <header className="flex min-h-16 w-full items-center justify-between border-b border-white/10 bg-slate-950/80 px-4 backdrop-blur md:px-8">
        <button
          onClick={() => router.push("/mini-games")}
          className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-slate-300 transition hover:bg-white/10 hover:text-white active:scale-95"
        >
          <ArrowLeft size={18} /> กลับ
        </button>
        <div className="flex items-center gap-2 rounded-full border border-cyan-300/30 bg-cyan-300/10 px-4 py-2 text-xs font-black tracking-[.2em] text-cyan-300">
          <Dices size={16} /> DICE GUESS
        </div>
        <button
          onClick={() => setSoundEnabled((enabled) => !enabled)}
          className="rounded-xl p-2 text-slate-300 transition hover:bg-white/10 active:scale-95"
          aria-label="เปิดปิดเสียง"
        >
          {soundEnabled ? <Volume2 size={19} /> : <VolumeX size={19} />}
        </button>
      </header>

      <div className="flex flex-col items-center justify-center min-h-[300px] gap-6">
        <motion.div
          onClick={rollDice}
          animate={
            isRolling
              ? { rotate: [0, 360, 720, 1080], scale: [1, 1.2, 0.9, 1] }
              : { rotate: 0, scale: 1 }
          }
          transition={{ duration: 1, ease: "easeInOut" }}
          className="w-24 h-24 bg-white border-4 border-slate-800 rounded-2xl flex items-center justify-center text-4xl font-bold shadow-xl cursor-pointer select-none text-slate-900"
        >
          {diceValue}
        </motion.div>

        <Button
          onClick={rollDice}
          disabled={isRolling}
          className="px-6 py-2.5 bg-indigo-600 text-white font-medium rounded-xl shadow-md hover:bg-indigo-500 disabled:opacity-50 transition-all"
        >
          {isRolling ? "กำลังทอย..." : "ทอยลูกเต๋า"}
        </Button>
      </div>
    </main>
  );
}
