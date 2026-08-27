"use client";

import { useEffect, useState, useCallback } from "react";
import { ArrowLeft, Brain, RotateCcw, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "antd";
type Operator = "+" | "-" | "×";
type Question = {
  left: number;
  right: number;
  operator: Operator;
  answer: number;
  options: number[];
  correctPosition: number;
};

const ROUND_TIME = 5;
const PENALTIES = [
  "ตอบไม่ทัน! ดื่ม 1 อึก 🍺",
  "โง่เลขเฉย! ดื่มคู่กับคนซ้ายมือ 🥂",
  "พักสมองด้วยการเต้น 5 วินาที 💃",
];

// 1. Helper สุ่มแบบ Cryptographically Secure
const randomIndex = (length: number) => {
  const bytes = new Uint32Array(1);
  // ใช้ globalThis เพื่อให้รันได้ทั้งบน Server (Node.js) และ Client (Browser)
  globalThis.crypto.getRandomValues(bytes);
  return bytes[0] % length;
};

// 2. Fisher-Yates Shuffle ป้องกัน Pattern ซ้ำ
const shuffleArray = <T,>(array: T[]): T[] => {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

// 3. ฟังก์ชันสร้างโจทย์คณิตศาสตร์ (ไม่มี Pattern + คำตอบหลอกไม่ซ้ำ)
const makeQuestion = (previousCorrectPosition = -1): Question => {
  const operator = (["+", "-", "×"] as Operator[])[randomIndex(3)];
  const left = operator === "×" ? randomIndex(12) + 1 : randomIndex(20) + 1;
  const right = operator === "×" ? randomIndex(12) + 1 : randomIndex(20) + 1;

  const first = operator === "-" ? Math.max(left, right) : left;
  const second = operator === "-" ? Math.min(left, right) : right;
  const answer =
    operator === "+"
      ? first + second
      : operator === "-"
        ? first - second
        : first * second;

  // สุ่ม Distractors แบบกระจายระยะ (-5 ถึง +5)
  const distractorsSet = new Set<number>();
  while (distractorsSet.size < 3) {
    const offset = randomIndex(10) - 5 || 1; // สุ่ม -5 ถึง +5 (ถ้าเป็น 0 ปรับเป็น 1)
    const val = answer + offset;
    if (val >= 0 && val !== answer) {
      distractorsSet.add(val);
    }
  }

  // รวมตัวเลือกและสับเปลี่ยนตำแหน่งอย่างจริงจัง
  let options = shuffleArray([answer, ...Array.from(distractorsSet)]);
  let correctPosition = options.indexOf(answer);

  // ป้องกันคำตอบถูกโผล่ตำแหน่งเดิมซ้ำกับข้อที่แล้ว
  if (correctPosition === previousCorrectPosition) {
    const swapTarget = (correctPosition + 1) % 4;
    [options[correctPosition], options[swapTarget]] = [
      options[swapTarget],
      options[correctPosition],
    ];
    correctPosition = swapTarget;
  }

  return {
    left: first,
    right: second,
    operator,
    answer,
    options,
    correctPosition,
  };
};

export default function MathBlitzPage() {
  const router = useRouter();
  const [question, setQuestion] = useState<Question>(() => makeQuestion());
  const [timeLeft, setTimeLeft] = useState(ROUND_TIME);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [penalty, setPenalty] = useState("");

  // ปรับปรุง Timer Handling กัน Memory Leak และรองรับ Precision สูง
  useEffect(() => {
    if (gameOver) return;

    const timer = setInterval(() => {
      setTimeLeft((current) => {
        if (current <= 0.1) {
          clearInterval(timer);
          setGameOver(true);
          setPenalty(PENALTIES[randomIndex(PENALTIES.length)]);
          return 0;
        }
        return Math.round((current - 0.1) * 10) / 10;
      });
    }, 100);

    return () => clearInterval(timer);
  }, [gameOver, question]);

  const answerQuestion = useCallback(
    (selectedOption: number, position: number) => {
      if (gameOver) return;

      if (selectedOption !== question.answer) {
        setGameOver(true);
        setPenalty(PENALTIES[randomIndex(PENALTIES.length)]);
        return;
      }

      setScore((prev) => prev + 1);
      setQuestion(makeQuestion(position));
      setTimeLeft(ROUND_TIME);
    },
    [gameOver, question.answer],
  );

  const reset = useCallback(() => {
    setQuestion(makeQuestion());
    setTimeLeft(ROUND_TIME);
    setScore(0);
    setGameOver(false);
    setPenalty("");
  }, []);

  const progressColor =
    timeLeft > 3 ? "#4ade80" : timeLeft > 1.5 ? "#facc15" : "#fb7185";

  return (
    <main className="min-h-screen w-screen overflow-hidden bg-[radial-gradient(circle_at_50%_15%,#312e81_0%,#09090b_58%,#020617_100%)] px-4 py-4 text-slate-50 select-none touch-none md:px-8 grid grid-rows-[auto_1fr]">
      {/* HEADER */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between border-b border-white/10 pb-4">
        <button
          onClick={() => router.push("/mini-games")}
          className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-slate-300 transition hover:bg-white/10 hover:text-white active:scale-95"
        >
          <ArrowLeft size={18} /> กลับ
        </button>
        <div className="flex items-center gap-2 rounded-full border border-cyan-300/30 bg-cyan-300/10 px-4 py-2 text-xs font-black tracking-[.2em] text-cyan-300">
          <Brain size={16} /> MATH BLITZ
        </div>
        <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm font-black text-amber-300">
          SCORE {score}
        </div>
      </header>

      {/* MAIN GAME AREA - Grid Center */}
      <section className="mx-auto grid w-full max-w-4xl place-content-center text-center py-6">
        <div className="grid justify-items-center">
          <p className="text-xs font-black uppercase tracking-[.3em] text-fuchsia-300">
            Neon arcade / quick thinking
          </p>
          <h1 className="mt-2 text-4xl font-black text-white md:text-6xl">
            โจทย์เลขเจ้าปัญหา
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
            ตอบโจทย์ให้ไวที่สุด มีเวลา 5 วินาทีต่อข้อ
            ตอบผิดหรือช้าเกินไปเกมจบทันที
          </p>
        </div>

        {!gameOver ? (
          <div className="mt-6 grid gap-6 w-full max-w-2xl mx-auto">
            {/* PROGRESS BAR */}
            <div className="grid gap-1.5">
              <div className="h-3 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full transition-all duration-100 ease-linear"
                  style={{
                    width: `${(timeLeft / ROUND_TIME) * 100}%`,
                    backgroundColor: progressColor,
                    boxShadow: `0 0 18px ${progressColor}`,
                  }}
                />
              </div>
              <div className="flex justify-between text-xs font-bold text-slate-400">
                <span>TIME LEFT</span>
                <span style={{ color: progressColor }}>
                  {timeLeft.toFixed(1)}s
                </span>
              </div>
            </div>

            {/* QUESTION CARD */}
            <div
              key={`${question.left}-${question.right}-${question.operator}-${score}`}
              className="animate-in fade-in zoom-in-95 duration-200 grid place-content-center gap-2 rounded-4xl border border-fuchsia-300/20 bg-zinc-900/80 px-5 py-8 shadow-[0_20px_70px_rgba(76,29,149,.3)] md:py-12"
            >
              <p className="text-xs font-bold uppercase tracking-[.25em] text-fuchsia-300">
                Solve this
              </p>
              <div className="text-6xl font-black tracking-tight text-white md:text-8xl">
                {question.left}{" "}
                <span className="text-cyan-300">{question.operator}</span>{" "}
                {question.right} <span className="text-slate-500">= ?</span>
              </div>
            </div>

            {/* OPTIONS (2x2 Grid) */}
            <div className="grid grid-cols-2 gap-3">
              {question.options.map((option, position) => (
                <button
                  key={`${option}-${position}`}
                  onClick={() => answerQuestion(option, position)}
                  className="rounded-2xl border border-white/10 bg-white/5 px-4 py-5 text-2xl font-black text-white transition-all duration-150 hover:-translate-y-1 hover:border-cyan-300 hover:bg-cyan-300/10 active:scale-95 md:py-6 md:text-3xl"
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* GAME OVER CARD - Grid Centered */
          <div className="mt-6 animate-in fade-in zoom-in-95 duration-200 grid place-items-center justify-center gap-2 rounded-3xl border border-slate-800 bg-slate-900/90 p-6 md:p-10 w-full max-w-md mx-auto">
            <Sparkles className="text-amber-400" size={36} />
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Game over
            </p>
            <h2 className="text-4xl font-extrabold text-white md:text-6xl">
              {score} คะแนน
            </h2>
            <p className="text-base font-medium text-amber-300">{penalty}</p>
            <Button
              type="default"
              size="large"
              onClick={reset}
              className="!mt-4 !inline-flex !items-center !justify-center !gap-2 !rounded-xl !bg-white !px-6 !py-6 !text-sm !font-bold !text-slate-950 !border-none hover:!bg-slate-200 active:!scale-95 transition-all"
            >
              เล่นอีกรอบ
            </Button>
          </div>
        )}
      </section>
    </main>
  );
}
