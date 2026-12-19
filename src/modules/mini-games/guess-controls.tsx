import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { specials, parityLabel, type Special, type Parity, emojis, type PickNumber, type Power, type Reaction } from "@/lib/guess-rules";
import s from "./number-guess-stage.module.css";

export function avatar(id: string) {
  const faces = ["🐯","🐼","🐸","🐵","🐧","🦊","🐨","🐲","🐶","🐱","🦁","🐰"];
  return faces[Array.from(id).reduce((n,c) => n + c.charCodeAt(0), 0) % faces.length];
}

export function pickLabel(pick: PickNumber) {
  return pick.power === "pair" ? pick.value + " / " + pick.extra : pick.value + (pick.power === "double" ? " ⚡×2" : pick.power === "shield" ? " 🛡️" : "");
}

export function RoundBadge({ special }: { special?: Special }) {
  if (!special) return null;
  const [title, rule] = specials[special];
  return <div className={s.special} role="status"><strong>{title}</strong> {rule}</div>;
}

export function SideQuest({ choice, send, disabled }: {
  choice?: Parity; send: (side: Parity) => void; disabled: boolean;
}) {
  return <div className={s.quest}>
    <strong>🪙 เลขเฉลยเป็นคู่หรือคี่?</strong>
    <small>{choice ? "ล็อกเลข" + parityLabel(choice) + " แล้ว · รอลุ้นตอนเฉลย" : "เลือกครั้งเดียว · ถูกได้เพิ่ม 150 แต้ม"}</small>
    <div className={s.powers}>
      {(["even", "odd"] as const).map(side =>
        <button key={side} disabled={disabled || !!choice} aria-pressed={choice === side} onClick={() => send(side)}>
          เลข{parityLabel(side)}
        </button>)}
    </div>
  </div>;
}

export function QuestResult({ parity, parityBonus }: { parity?: Parity; parityBonus?: number }) {
  return parity ? <small className="block">🪙 เลือกเลข{parityLabel(parity)} · {parityBonus ? "รวมโบนัส 150 แต้ม" : "ไม่ได้โบนัส"}</small> : null;
}

export function Controls({ submit, disabled, used = [], live, score, streak = 0, id }: {
  submit: (pick: PickNumber) => void; disabled: boolean; used?: Power[]; live?: boolean;
  score: number; streak?: number; id: string;
}) {
  const [power, choose] = useState<Power>();
  const [value, set] = useState("50");
  const [extra, second] = useState("75");
  const duplicate = power === "pair" && Number(value) === Number(extra);
  function dial(label: string, text: string, update: (n: string) => void) {
    const shift = (step: number) => update(String(Math.min(100, Math.max(1, Number(text) + step))));
    return <div className={s.dial}>
      <button type="button" onClick={() => shift(-5)}>−5</button>
      <button type="button" onClick={() => shift(-1)}>−</button>
      <input type="number" inputMode="numeric" min={1} max={100} required aria-label={label}
        value={text} onFocus={e => e.target.select()} onChange={e => update(e.target.value)} />
      <button type="button" onClick={() => shift(1)}>+</button>
      <button type="button" onClick={() => shift(5)}>+5</button>
      <label>1<input type="range" min={1} max={100} aria-label={"เลื่อน" + label}
        value={text || 1} onChange={e => update(e.target.value)} />100</label>
    </div>;
  }
  return <form className={s.controls} onSubmit={e => {
    e.preventDefault();
    if (!duplicate && !disabled) submit({ value: Number(value), power, extra: power === "pair" ? Number(extra) : undefined });
  }}>
    <div className="flex justify-between font-bold"><span>{avatar(id)} {score.toLocaleString()} แต้ม</span><span>🔥 ต่อเนื่อง {streak} รอบ</span></div>
    {dial("คำทาย (1–100)", value, set)}
    {power === "pair" && dial("คำทายที่สอง", extra, second)}
    {duplicate && <span role="alert">เลือกเลขสองตัวที่ต่างกัน</span>}
    <div className={`${s.powers} ${s.items}`}>
      {(["double","pair","shield"] as const).map(item =>
        <button key={item} type="button" disabled={used.includes(item)} aria-pressed={item === power}
          onClick={() => choose(power === item ? undefined : item)}>
          {item === "double" ? "⚡ คูณสอง" : item === "pair" ? "🎯 ทายสองเลข" : "🛡️ โล่กันพลาด"}
          <small>{used.includes(item) ? "ใช้แล้ว" : item === "double" ? "คะแนนพื้นฐาน ×2" : item === "pair" ? "นับเลขที่ใกล้กว่า" : "ขั้นต่ำ 500 แต้ม"}</small>
        </button>)}
    </div>
    <small>เลือกได้ 1 ชิ้นต่อรอบ · ใช้ได้อย่างละ 1 ครั้งต่อ{live ? "เกม" : " 3 รอบ"}</small>
    <button className={s.fire} disabled={disabled || duplicate}>🚀 ส่งคำทาย {power === "double" ? "×2" : ""}</button>
  </form>;
}

export function Rules({ live = false }) {
  return <details className="my-3 text-sm leading-6">
    <summary className="cursor-pointer font-bold">🏆 ทายเป๊ะ +1,000 · ดูวิธีคิดคะแนน</summary>
    ห่าง 1–5 ได้ 800 · 6–10 ได้ 500 · 11–20 ได้ 200 · เกิน 20 ได้ 0 แต้ม
    <br/>ทุกข้อที่ 3 สุ่มแจ็กพอต ×3 นักแม่นเลข หรือรอบช่วยชีวิต · คูณสองใช้ร่วมกับแจ็กพอตได้ถึง ×6
    <br/>หลังส่งคำทาย เลือกคู่หรือคี่ก่อนเฉลย รับเพิ่ม 150 ถ้าถูก · ตัวคูณใช้เฉพาะคะแนนพื้นฐาน
    <br/>ห่างไม่เกิน 5 ทุก 3 รอบติดกัน +200 แต้ม
    {live && " · ห่างไม่เกิน 5 ได้โบนัสความเร็วสูงสุด 100 ตามสัดส่วนเวลาที่เหลือ"}
  </details>;
}

export function Party({ send, reactions, phase, seconds, names }: {
  send: (emoji: string) => void; reactions: Reaction[]; phase: string; seconds?: number; names: Map<string,string>;
}) {
  const audio = useRef<AudioContext | null>(null);
  const [sound, toggle] = useState(false);
  const next = useRef(0);
  const tick = seconds && seconds <= 5 ? seconds : 0;
  useEffect(() => () => { void audio.current?.close(); }, []);
  useEffect(() => {
    const ctx = audio.current;
    if (!sound || !ctx) return;
    const notes = phase === "finished" ? [523,659,784,1046] : phase === "reveal" ? [440,659,880] : tick ? [880] : [523];
    notes.forEach((hz,i) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain(), start = ctx.currentTime + i * .12;
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(.07, start);
      gain.gain.exponentialRampToValueAtTime(.001, start + .18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + .2);
    });
  }, [phase, sound, tick]);
  return <div className={s.party}>
    {reactions.slice(-6).map((r,i) => <span key={r.id} style={{left: (i * 13 + 5) + "%"}}>{r.emoji} {names.get(r.sender) ?? "โฮสต์"}</span>)}
    {emojis.map(e => <button key={e} onClick={() => {
      if (Date.now() < next.current) return;
      next.current = Date.now() + 850;
      send(e);
    }}>{e}</button>)}
    <button aria-label={sound ? "ปิดเสียง" : "เปิดเสียง"} aria-pressed={sound} onClick={() => {
      if (!sound) {
        audio.current ??= new AudioContext();
        void audio.current.resume();
      } else void audio.current?.suspend();
      toggle(!sound);
    }}>{sound ? <Volume2/> : <VolumeX/>}</button>
  </div>;
}
