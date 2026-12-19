// Standard 52-card ranks and suits
type Suit = "hearts" | "diamonds" | "clubs" | "spades";
export type Rank =
  | "A"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "10"
  | "J"
  | "Q"
  | "K";
export type GameMode = "kings-cup" | "full-deck";
export type RulePreset = "standard" | "drinking";
export type BuddyMode = "replace" | "stack";
export const CARD_EFFECTS = {
  none: {
    label: "แสดงกติกาอย่างเดียว",
    title: "กติกาประจำไพ่",
    desc: "ทำตามกติกาที่ตกลงกันในวง",
  },
  mate: {
    label: "เลือกบัดดี้",
    title: "เลือกบัดดี้ 🔗",
    desc: "เลือกเพื่อน 1 คนเป็นบัดดี้ เมื่อคนหนึ่งต้องดื่ม อีกคนดื่มด้วย",
  },
  rule: {
    label: "ตั้งกฎประจำวง",
    title: "ตั้งกฎประจำวง ⚖️",
    desc: "คนจั่วตั้งกฎใหม่ 1 ข้อให้ทุกคนทำตามจนจบรอบ ใครฝ่าฝืนต้องดื่ม",
  },
  question: {
    label: "ตั้ง Question Master",
    title: "Question Master 👑",
    desc: "ใครเผลอตอบคำถามคนจั่วต้องดื่ม ตำแหน่งนี้จะเปลี่ยนเมื่อมีคนจั่วไพ่ที่ตั้ง Question Master อีกครั้ง",
  },
  angel: {
    label: "รับการ์ดนางฟ้า",
    title: "การ์ดนางฟ้า 👼",
    desc: "คนจั่วได้สิทธิ์ข้ามการดื่มหรือขอพักได้ 1 ครั้ง กดใช้การ์ดนางฟ้าเมื่อต้องการใช้สิทธิ์",
  },
  "mini-game": {
    label: "เลือกมินิเกม",
    title: "เลือกมินิเกม 🎮",
    desc: "คนจั่วเลือกมินิเกมให้วงเล่น หรือข้ามเพื่อส่งตาให้คนถัดไป",
  },
} as const;

export type CardEffect = keyof typeof CARD_EFFECTS;
type RuleDefinition = { title: string; desc: string; effect?: CardEffect };

export interface Card {
  id: string;
  rank: Rank;
  suit: Suit;
  ruleTitle: string;
  ruleDesc: string;
  effect: CardEffect;
  drawnBy?: string;
}

export interface CustomRule {
  rank: Rank;
  title: string;
  desc: string;
  effect: CardEffect;
}

// Preset configurations for the game
const DEFAULT_RULES: Record<Rank, RuleDefinition> = {
  A: {
    title: "A - ขวาขยับดริ๊งก์ ➡️",
    desc: "คนทางขวาของคนจั่วต้องดื่ม 1 อึก!",
  },
  "2": {
    title: "2 - ชี้เป้าเลือกเพื่อน 👉",
    desc: "ชี้เป้า! เลือกเพื่อนในวง 1 คนมาดื่มพร้อมกับคุณ",
  },
  "3": {
    title: "3 - ดื่มคนเดียว 👤",
    desc: "หวานเจี๊ยบ! คนจั่วรับไป 1 อึกเต็มๆ",
  },
  "4": {
    title: "4 - แตะพื้นล่าช้า ⬇️",
    desc: "ทุกคนต้องก้มแตะพื้นด่วน! ใครแตะพื้นช้าที่สุดในวง ดื่ม!",
  },
  "5": {
    title: "5 - บัดดี้/คู่หูคู่ดื่ม 🔗",
    desc: "เลือกเพื่อน 1 คนมาเป็นคู่หู หลังจากนี้ถ้าคุณดื่ม เขาต้องดื่มด้วย!",
    effect: "mate",
  },
  "6": {
    title: "6 - สุภาพสตรีดริ๊งก์ 👩",
    desc: "สาวๆ สุภาพสตรีในวงทุกคนต้องดื่มคนละ 1 อึก",
  },
  "7": {
    title: "7 - ชี้ฟ้าหาชะตา 🌤️",
    desc: "ทุกคนต้องยกมือชี้ฟ้าทันที! ใครชี้ฟ้าช้าที่สุด ดื่ม!",
  },
  "8": {
    title: "8 - สุภาพบุรุษดริ๊งก์ 🤵",
    desc: "หนุ่มๆ สุภาพบุรุษในวงทุกคนต้องดื่มคนละ 1 อึก",
  },
  "9": {
    title: "9 - สัมผัสคำคล้องจอง 🗣️",
    desc: "คนจั่วพูดคำเริ่มแรก จากนั้นทุกคนต้องพูดคำสะกด/สัมผัสสระเดียวกันวนไป ใครพูดช้าหรือซ้ำ ดื่ม!",
  },
  "10": {
    title: "10 - ฉันไม่เคย... 🤫",
    desc: 'คนจั่วบอกเรื่องที่ตัวเอง "ไม่เคยทำ" 1 อย่าง ใครในวงเคยทำสิ่งนั้น ดื่ม!',
  },
  J: {
    title: "J - กฎเหล็กของกลุ่ม ⚖️",
    desc: "ตั้งกฎใหม่ 1 ข้อให้ทุกคนต้องทำตาม (เช่น ห้ามพูดคำหยาบ, ห้ามแตะโทรศัพท์) ใครเผลอทำผิดกฎ ดื่ม!",
    effect: "rule",
  },
  Q: {
    title: "Q - Question Master 👑",
    desc: CARD_EFFECTS.question.desc,
    effect: "question",
  },
  K: {
    title: "K - ราชาแห่งเกมส์ 🏆",
    desc: "สั่งใครก็ได้ ทำอะไรฏ้ได้ แค่อยู่ในขอบเขต!",
  },
};

const DRINKING_RULES: Record<Rank, RuleDefinition> = {
  A: {
    title: "A - แจก 1 ส่วน 🎯",
    desc: "เลือกเพื่อน 1 คนดื่ม 1/4 แก้ว (หรือเลือกดื่มเอง)",
  },
  "2": {
    title: "2 - แจก 2 ส่วน ✌️",
    desc: "เลือกเพื่อน 1 คนดื่ม 2/4 แก้ว (หารให้เพื่อนกี่คนก็ได้)",
  },
  "3": {
    title: "3 - แจก 3 ส่วน 🤟",
    desc: "เลือกเพื่อนดื่มรวม 3/4 แก้ว (หารให้เพื่อนกี่คนก็ได้)",
  },
  "4": {
    title: "4 - แจก 4 ส่วน (ยกแก้ว!) 🍺",
    desc: "เลือกเพื่อนดื่มรวม 4/4 แก้ว (จะสั่งคนเดียวหมดแก้ว หรือหารกี่คนก็ได้)",
  },
  "5": {
    title: "5 - หาบัดดี้ร่วมชะตากรรม 👯‍♂️",
    desc: CARD_EFFECTS.mate.desc,
    effect: "mate",
  },
  "6": {
    title: "6 - สร้างมินิเกม 🎮",
    desc: "คนจั่วเลือกมินิเกมมาเล่น 1 เกม คนแพ้ต้องดื่ม! (ดูไอเดียเกมด้านล่าง)",
    effect: "mini-game",
  },
  "7": {
    title: "7 - ดื่มทั้งวง! 🍻",
    desc: "ทุกคนในวงยกดื่มพร้อมกันคนละ 1 อึก",
  },
  "8": {
    title: "8 - การ์ดนางฟ้า 👼",
    desc: "เก็บไว้กับตัวได้! ใช้รอดจากการดื่ม 1 ครั้ง หรือใช้ขอตัวไปเข้าห้องน้ำ (ใช้ได้ครั้งเดียว)",
    effect: "angel",
  },
  "9": {
    title: "9 - คนซ้ายมือดื่ม ⬅️",
    desc: "เพื่อนที่นั่งทางซ้ายมือของคนจั่ว ดื่ม 1 อึก",
  },
  "10": {
    title: "10 - คนขวามือดื่ม ➡️",
    desc: "เพื่อนที่นั่งทางขวามือของคนจั่ว ดื่ม 1 อึก",
  },
  J: {
    title: "J - พระเจ้าสร้างกฎ 📜",
    desc: "ตั้งกฎใหม่ขึ้นมา 1 ข้อ (เช่น ห้ามใช้มือขวายกแก้ว) ใครฝ่าฝืนดื่ม 1 อึก! (อยู่จนจบเกม)",
    effect: "rule",
  },
  Q: {
    title: "Q - ห้ามคุยด้วย 🤐",
    desc: "ห้ามใครพูดคุยกับคนจั่วได้ใบนี้! ใครหลุดพูดด้วย ดื่ม 1 อึก",
    effect: "question",
  },
  K: {
    title: "K - คำสั่งราชา 👑",
    desc: "สั่งใครทำอะไรก็ได้ 1 อย่าง (ถ้าทำไม่ได้หรือไม่ทำ ต้องดื่มหมดแก้ว!)",
  },
};

// Identify the two preset descriptions stored by earlier rounds.
const LEGACY_RULE_DESCRIPTIONS: Partial<Record<RulePreset, Partial<Record<Rank, string>>>> = {
  standard: { Q: "คุณคือ Question Master! ใครเผลอคุยหรือตอบคำถามคุณ ต้องดื่ม! (จนกว่าจะมีคนจั่วได้ Q ใบถัดไป)" },
  drinking: { "5": "เลือกบัดดี้ 1 คน ใครโดนสั่งดื่ม บัดดี้ต้องดื่มตาม! (เป็นจนกว่าจะมีคนจั่วได้ 5 ใบใหม่)" },
};

function getPresetRule(preset: RulePreset, rank: Rank) {
  return (preset === "drinking" ? DRINKING_RULES : DEFAULT_RULES)[rank];
}

function getDefaultRuleCopy(preset: RulePreset, rank: Rank, effect: CardEffect) {
  const presetRule = getPresetRule(preset, rank);
  if (effect === (presetRule.effect ?? "none")) return presetRule;

  const copy = CARD_EFFECTS[effect];
  return { title: `${rank} - ${copy.title}`, desc: copy.desc };
}

export function updateRuleCopy(rule: CustomRule, effect: CardEffect, preset: RulePreset): CustomRule {
  const presetRule = getPresetRule(preset, rule.rank);
  const current = getDefaultRuleCopy(preset, rule.rank, rule.effect);
  const next = getDefaultRuleCopy(preset, rule.rank, effect);
  const usesDefaultTitle = rule.title === current.title || rule.title === presetRule.title ||
    (preset === "standard" && rule.rank === "Q" && rule.title === "Q - ห้ามคุยกับราชินี 👑");
  const usesDefaultDescription = rule.desc === current.desc || rule.desc === presetRule.desc ||
    rule.desc === LEGACY_RULE_DESCRIPTIONS[preset]?.[rule.rank];

  return {
    ...rule,
    effect,
    title: usesDefaultTitle ? next.title : rule.title,
    desc: usesDefaultDescription ? next.desc : rule.desc,
  };
}

export function restoreCardCopy(card: Card, preset: RulePreset): Card {
  const rule = updateRuleCopy(
    { rank: card.rank, effect: card.effect, title: card.ruleTitle, desc: card.ruleDesc },
    card.effect,
    preset,
  );
  return { ...card, ruleTitle: rule.title, ruleDesc: rule.desc };
}

export const createCustomRules = (preset: RulePreset): Record<Rank, CustomRule> => {
  const source = preset === "drinking" ? DRINKING_RULES : DEFAULT_RULES;
  const rules: Partial<Record<Rank, CustomRule>> = {};
  (Object.keys(source) as Rank[]).forEach((rank) => {
    rules[rank] = { rank, effect: "none", ...source[rank] };
  });
  return rules as Record<Rank, CustomRule>;
};

const buildFairDeck = (cards: Card[]) => {
  const remaining = [...cards];
  const ordered: Card[] = [];

  while (remaining.length > 0) {
    const recentCards = ordered.slice(-4);
    const weightedCards = remaining.map((card) => {
      let weight = 1;

      const sameRankMatches = recentCards.filter(
        (item) => item.rank === card.rank,
      ).length;
      const sameSuitMatches = recentCards.filter(
        (item) => item.suit === card.suit,
      ).length;
      const sameExactMatches = recentCards.filter(
        (item) => item.id === card.id,
      ).length;

      if (sameRankMatches > 0) weight -= 0.62 * sameRankMatches;
      if (sameSuitMatches > 0) weight -= 0.24 * sameSuitMatches;
      if (sameExactMatches > 0) weight = 0;

      return { card, weight: Math.max(weight, 0.08) };
    });

    const totalWeight = weightedCards.reduce(
      (sum, item) => sum + item.weight,
      0,
    );

    let threshold = Math.random() * totalWeight;
    let selected = weightedCards[0];

    for (const item of weightedCards) {
      threshold -= item.weight;
      if (threshold <= 0) {
        selected = item;
        break;
      }
    }

    ordered.push(selected.card);
    const indexToRemove = remaining.findIndex(
      (card) => card.id === selected.card.id,
    );
    if (indexToRemove >= 0) {
      remaining.splice(indexToRemove, 1);
    }
  }

  return ordered;
};

export const SUIT_SYMBOLS: Record<Suit, string> = {
  hearts: "♥",
  diamonds: "♦",
  clubs: "♣",
  spades: "♠",
};

export const SUIT_COLORS: Record<Suit, string> = {
  hearts: "#ef4444", // Red
  diamonds: "#f97316", // Orange-Red
  clubs: "#38bdf8", // Blue
  spades: "#a855f7", // Purple
};

export function standardCards() {
  const suits: Suit[] = ["hearts", "diamonds", "clubs", "spades"];
  const ranks: Rank[] = [
    "A",
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
    "8",
    "9",
    "10",
    "J",
    "Q",
    "K",
  ];
  return ranks.flatMap(rank => suits.map(suit => ({ rank, suit })));
}

export function createDeck(customRules: Record<Rank, CustomRule>) {
  return buildFairDeck(standardCards().map(({ rank, suit }) => {
    const rule = customRules[rank];
    return {
      id: `${rank}-${suit}`, rank, suit,
      ruleTitle: rule.title, ruleDesc: rule.desc, effect: rule.effect,
    };
  }));
}
