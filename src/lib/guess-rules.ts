export const emojis = ["🔥", "😂", "😱", "👏", "💖"];
export type Power = "double" | "pair" | "shield";
export type Parity = "even" | "odd";
export const specials = {
  jackpot: ["💰 แจ็กพอต", "คะแนนพื้นฐาน ×3"],
  precision: ["🏹 นักแม่นเลข", "ห่างไม่เกิน 2 รับเพิ่ม 750 แต้ม"],
  rescue: ["🪂 รอบช่วยชีวิต", "ส่งคำทายแล้วได้อย่างน้อย 400 แต้มพื้นฐาน"],
};
export type Special = keyof typeof specials;
export function rollRound(round: number): Special | undefined {
  if (round % 3) return undefined;
  const keys = Object.keys(specials) as Special[];
  return keys[Math.floor(Math.random() * keys.length)];
}
export function parityLabel(side: Parity) {
  return side === "even" ? "คู่" : "คี่";
}
export type PickNumber = { value: number; power?: Power; extra?: number };
export type Reaction = { id: string; emoji: string; sender: string };

export function validPick(pick: PickNumber, used: Power[]) {
  const valid = (n?: number) => Number.isInteger(n) && n! >= 1 && n! <= 100;
  return valid(pick.value) && (pick.power === undefined ||
    (!used.includes(pick.power) && (pick.power === "double" || pick.power === "shield" ||
      (pick.power === "pair" && valid(pick.extra) && pick.extra !== pick.value))));
}

export function evaluate(pick: PickNumber, answer: number, previous: number, speed = 0, special?: Special, parity?: Parity) {
  const distance = Math.min(Math.abs(answer - pick.value),
    pick.power === "pair" ? Math.abs(answer - pick.extra!) : Infinity);
  const base = distance === 0 ? 1000 : distance <= 5 ? 800 : distance <= 10 ? 500 : distance <= 20 ? 200 : 0;
  const streak = distance <= 5 ? previous + 1 : 0;
  const combo = streak && streak % 3 === 0 ? 200 : 0;
  const bonus = streak ? speed : 0;
  const protectedBase = Math.max(base, pick.power === "shield" ? 500 : special === "rescue" ? 400 : 0);
  const multiplier = (pick.power === "double" ? 2 : 1) * (special === "jackpot" ? 3 : 1);
  const precision = special === "precision" && distance <= 2 ? 750 : 0;
  const parityBonus = parity === (answer % 2 ? "odd" : "even") ? 150 : 0;
  const points = protectedBase * multiplier + precision + combo + bonus + parityBonus;
  return { distance, points, streak, combo, bonus, parityBonus, parity };
}
