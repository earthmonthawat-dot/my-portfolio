"use client";
import React, { useState, useEffect } from "react";
import {
  Box,
  Typography,
  Grid,
  TextField,
  Button as MuiButton,
  IconButton,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Paper,
  Dialog,
  DialogContent,
  DialogTitle,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Tooltip,
  Drawer,
} from "@mui/material";
import {
  Card as AntCard,
  Button as AntButton,
  Tag,
  Progress,
  Space,
} from "antd";
import { getThemeColors, type AppThemeMode } from "@/theme/theme";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import RefreshIcon from "@mui/icons-material/Refresh";
import HistoryIcon from "@mui/icons-material/History";
import CloseIcon from "@mui/icons-material/Close";
import LocalBarIcon from "@mui/icons-material/LocalBar";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import GroupAddIcon from "@mui/icons-material/GroupAdd";
import GavelIcon from "@mui/icons-material/Gavel";
import LinkIcon from "@mui/icons-material/Link";
import { colors } from "@/theme/theme";
import { miniGames, type MiniGameId } from "@/modules/mini-games";

// Standard 52-card ranks and suits
type Suit = "hearts" | "diamonds" | "clubs" | "spades";
type Rank =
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
type GameMode = "kings-cup" | "full-deck";
type RulePreset = "standard" | "drinking";
type BuddyMode = "replace" | "stack";
type MiniGame = MiniGameId | "custom";
type MathQuestion = {
  left: number;
  right: number;
  operator: "+" | "-" | "×";
  answer: number;
  options: number[];
};
type ActionType = "drink" | "game" | "rule" | "mate" | "cup";
type RuleDefinition = { title: string; desc: string; actionType: ActionType };

const randomMathInt = (max: number) => {
  const bytes = new Uint32Array(1);
  window.crypto.getRandomValues(bytes);
  return bytes[0] % max;
};

interface Card {
  id: string;
  rank: Rank;
  suit: Suit;
  ruleTitle: string;
  ruleDesc: string;
  actionType: ActionType;
  drawnBy?: string;
}

interface CustomRule {
  rank: Rank;
  title: string;
  desc: string;
  actionType: ActionType;
}

// Preset configurations for the game
const DEFAULT_RULES: Record<Rank, RuleDefinition> = {
  A: {
    title: "A - ขวาขยับดริ๊งก์ ➡️",
    desc: "คนทางขวาของคนจั่วต้องดื่ม 1 อึก!",
    actionType: "drink",
  },
  "2": {
    title: "2 - ชี้เป้าเลือกเพื่อน 👉",
    desc: "ชี้เป้า! เลือกเพื่อนในวง 1 คนมาดื่มพร้อมกับคุณ",
    actionType: "drink",
  },
  "3": {
    title: "3 - ดื่มคนเดียว 👤",
    desc: "หวานเจี๊ยบ! คนจั่วรับไป 1 อึกเต็มๆ",
    actionType: "drink",
  },
  "4": {
    title: "4 - แตะพื้นล่าช้า ⬇️",
    desc: "ทุกคนต้องก้มแตะพื้นด่วน! ใครแตะพื้นช้าที่สุดในวง ดื่ม!",
    actionType: "game",
  },
  "5": {
    title: "5 - บัดดี้/คู่หูคู่ดื่ม 🔗",
    desc: "เลือกเพื่อน 1 คนมาเป็นคู่หู หลังจากนี้ถ้าคุณดื่ม เขาต้องดื่มด้วย!",
    actionType: "mate",
  },
  "6": {
    title: "6 - สุภาพสตรีดริ๊งก์ 👩",
    desc: "สาวๆ สุภาพสตรีในวงทุกคนต้องดื่มคนละ 1 อึก",
    actionType: "drink",
  },
  "7": {
    title: "7 - ชี้ฟ้าหาชะตา 🌤️",
    desc: "ทุกคนต้องยกมือชี้ฟ้าทันที! ใครชี้ฟ้าช้าที่สุด ดื่ม!",
    actionType: "game",
  },
  "8": {
    title: "8 - สุภาพบุรุษดริ๊งก์ 🤵",
    desc: "หนุ่มๆ สุภาพบุรุษในวงทุกคนต้องดื่มคนละ 1 อึก",
    actionType: "drink",
  },
  "9": {
    title: "9 - สัมผัสคำคล้องจอง 🗣️",
    desc: "คนจั่วพูดคำเริ่มแรก จากนั้นทุกคนต้องพูดคำสะกด/สัมผัสสระเดียวกันวนไป ใครพูดช้าหรือซ้ำ ดื่ม!",
    actionType: "game",
  },
  "10": {
    title: "10 - ฉันไม่เคย... 🤫",
    desc: 'คนจั่วบอกเรื่องที่ตัวเอง "ไม่เคยทำ" 1 อย่าง ใครในวงเคยทำสิ่งนั้น ดื่ม!',
    actionType: "game",
  },
  J: {
    title: "J - กฎเหล็กของกลุ่ม ⚖️",
    desc: "ตั้งกฎใหม่ 1 ข้อให้ทุกคนต้องทำตาม (เช่น ห้ามพูดคำหยาบ, ห้ามแตะโทรศัพท์) ใครเผลอทำผิดกฎ ดื่ม!",
    actionType: "rule",
  },
  Q: {
    title: "Q - ห้ามคุยกับราชินี 👑",
    desc: "คุณคือ Question Master! ใครเผลอคุยหรือตอบคำถามคุณ ต้องดื่ม! (จนกว่าจะมีคนจั่วได้ Q ใบถัดไป)",
    actionType: "game",
  },
  K: {
    title: "K - ราชาแห่งเกมส์ 🏆",
    desc: "สั่งใครก็ได้ ทำอะไรฏ้ได้ แค่อยู่ในขอบเขต!",
    actionType: "cup",
  },
};

const DRINKING_RULES: Record<Rank, RuleDefinition> = {
  A: {
    title: "A - แจก 1 ส่วน 🎯",
    desc: "เลือกเพื่อน 1 คนดื่ม 1/4 แก้ว (หรือเลือกดื่มเอง)",
    actionType: "drink",
  },
  "2": {
    title: "2 - แจก 2 ส่วน ✌️",
    desc: "เลือกเพื่อน 1 คนดื่ม 2/4 แก้ว (หารให้เพื่อนกี่คนก็ได้)",
    actionType: "drink",
  },
  "3": {
    title: "3 - แจก 3 ส่วน 🤟",
    desc: "เลือกเพื่อนดื่มรวม 3/4 แก้ว (หารให้เพื่อนกี่คนก็ได้)",
    actionType: "drink",
  },
  "4": {
    title: "4 - แจก 4 ส่วน (ยกแก้ว!) 🍺",
    desc: "เลือกเพื่อนดื่มรวม 4/4 แก้ว (จะสั่งคนเดียวหมดแก้ว หรือหารกี่คนก็ได้)",
    actionType: "drink",
  },
  "5": {
    title: "5 - หาบัดดี้ร่วมชะตากรรม 👯‍♂️",
    desc: "เลือกบัดดี้ 1 คน ใครโดนสั่งดื่ม บัดดี้ต้องดื่มตาม! (เป็นจนกว่าจะมีคนจั่วได้ 5 ใบใหม่)",
    actionType: "mate",
  },
  "6": {
    title: "6 - สร้างมินิเกม 🎮",
    desc: "คนจั่วเลือกมินิเกมมาเล่น 1 เกม คนแพ้ต้องดื่ม! (ดูไอเดียเกมด้านล่าง)",
    actionType: "game",
  },
  "7": {
    title: "7 - ดื่มทั้งวง! 🍻",
    desc: "ทุกคนในวงยกดื่มพร้อมกันคนละ 1 อึก",
    actionType: "drink",
  },
  "8": {
    title: "8 - การ์ดนางฟ้า 👼",
    desc: "เก็บไว้กับตัวได้! ใช้รอดจากการดื่ม 1 ครั้ง หรือใช้ขอตัวไปเข้าห้องน้ำ (ใช้ได้ครั้งเดียว)",
    actionType: "game",
  },
  "9": {
    title: "9 - คนซ้ายมือดื่ม ⬅️",
    desc: "เพื่อนที่นั่งทางซ้ายมือของคนจั่ว ดื่ม 1 อึก",
    actionType: "drink",
  },
  "10": {
    title: "10 - คนขวามือดื่ม ➡️",
    desc: "เพื่อนที่นั่งทางขวามือของคนจั่ว ดื่ม 1 อึก",
    actionType: "drink",
  },
  J: {
    title: "J - พระเจ้าสร้างกฎ 📜",
    desc: "ตั้งกฎใหม่ขึ้นมา 1 ข้อ (เช่น ห้ามใช้มือขวายกแก้ว) ใครฝ่าฝืนดื่ม 1 อึก! (อยู่จนจบเกม)",
    actionType: "game",
  },
  Q: {
    title: "Q - ห้ามคุยด้วย 🤐",
    desc: "ห้ามใครพูดคุยกับคนจั่วได้ใบนี้! ใครหลุดพูดด้วย ดื่ม 1 อึก",
    actionType: "game",
  },
  K: {
    title: "K - คำสั่งราชา 👑",
    desc: "สั่งใครทำอะไรก็ได้ 1 อย่าง (ถ้าทำไม่ได้หรือไม่ทำ ต้องดื่มหมดแก้ว!)",
    actionType: "cup",
  },
};

const createCustomRules = (preset: RulePreset): Record<Rank, CustomRule> => {
  const source = preset === "drinking" ? DRINKING_RULES : DEFAULT_RULES;
  const rules: Partial<Record<Rank, CustomRule>> = {};
  (Object.keys(source) as Rank[]).forEach((rank) => {
    rules[rank] = { rank, ...source[rank] };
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

const SUIT_SYMBOLS: Record<Suit, string> = {
  hearts: "♥",
  diamonds: "♦",
  clubs: "♣",
  spades: "♠",
};

const SUIT_COLORS: Record<Suit, string> = {
  hearts: "#ef4444", // Red
  diamonds: "#f97316", // Orange-Red
  clubs: "#38bdf8", // Blue
  spades: "#a855f7", // Purple
};

export default function DrinkingGameModule({ mode }: { mode: AppThemeMode }) {
  const palette = getThemeColors(mode);
  const isDark = mode === "dark";
  const shellBackground = isDark
    ? "rgba(17, 24, 39, 0.65)"
    : "rgba(255, 255, 255, 0.78)";
  const shellBorder = isDark
    ? "rgba(255, 255, 255, 0.08)"
    : "rgba(15, 23, 42, 0.08)";
  // Game states
  const [gameState, setGameState] = useState<"setup" | "playing" | "gameover">(
    "setup",
  );
  const [players, setPlayers] = useState<string[]>([
    "Earth",
    "Boat",
    "Aris",
    "Lekk",
    "MIFFY",
    "Kidnap",
    "Ohm",
    "Marky",
    "Iicepp",
  ]);
  const [newPlayerName, setNewPlayerName] = useState("");
  const [activePlayerIndex, setActivePlayerIndex] = useState(0);
  const [gameMode, setGameMode] = useState<GameMode>("full-deck");
  const [rulePreset, setRulePreset] = useState<RulePreset>("drinking");
  const [buddyMode, setBuddyMode] = useState<BuddyMode>("replace");

  // Game logic states
  const [deck, setDeck] = useState<Card[]>([]);
  const [discardPile, setDiscardPile] = useState<Card[]>([]);
  const [currentCard, setCurrentCard] = useState<Card | null>(null);
  const [kingsCount, setKingsCount] = useState(0);
  const [angelCards, setAngelCards] = useState<Record<string, number>>({});

  // Rule customization states
  const [customRules, setCustomRules] = useState<Record<Rank, CustomRule>>(() =>
    createCustomRules("drinking"),
  );

  // Interactive prompt states
  const [activeMates, setActiveMates] = useState<
    Array<{ p1: string; p2: string }>
  >([]);
  const [activeJackRules, setActiveJackRules] = useState<string[]>([]);
  const [questionMaster, setQuestionMaster] = useState<string | null>(null);

  // Modal & Drawer UI states
  const [isCardModalOpen, setIsCardModalOpen] = useState(false);
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState(false);
  const [isRulesCustomizerOpen, setIsRulesCustomizerOpen] = useState(false);
  const [isMiniGameOpen, setIsMiniGameOpen] = useState(false);
  const [selectedMiniGame, setSelectedMiniGame] = useState<MiniGame | null>(
    null,
  );
  const [miniGameEndsRound, setMiniGameEndsRound] = useState(false);
  const [customMiniGameName, setCustomMiniGameName] = useState("");
  const [customMiniGameRules, setCustomMiniGameRules] = useState("");
  const [countingTarget, setCountingTarget] = useState(21);
  const [countingNumber, setCountingNumber] = useState(0);
  const [countingStarted, setCountingStarted] = useState(false);
  const [countingTargetVisible, setCountingTargetVisible] = useState(false);
  const [countingLoser, setCountingLoser] = useState("");
  const [mathQuestion, setMathQuestion] = useState<MathQuestion>({
    left: 8,
    right: 7,
    operator: "+",
    answer: 15,
    options: [15, 14, 16, 17],
  });
  const [mathTimeLeft, setMathTimeLeft] = useState(5);
  const [mathScore, setMathScore] = useState(0);
  const [mathGameStarted, setMathGameStarted] = useState(false);
  const [mathGameOver, setMathGameOver] = useState(false);
  const [mathPenalty, setMathPenalty] = useState("");

  // Special action form inputs
  const [selectedMate, setSelectedMate] = useState("");
  const [newCustomJackRule, setNewCustomJackRule] = useState("");
  const [fourthKingLoser, setFourthKingLoser] = useState("");

  // Auto-fill names for testing / quick start
  const handleAutoFill = () => {
    setPlayers(["A", "B", "C", "D", "E", "F", "G"]);
  };

  // Add new player
  const handleAddPlayer = () => {
    const name = newPlayerName.trim();
    if (!name) return;
    if (players.includes(name)) {
      alert("ชื่อซ้ำกันกรุณากรอกชื่ออื่นครับ");
      return;
    }
    setPlayers([...players, name]);
    setNewPlayerName("");
  };

  // Remove player
  const handleRemovePlayer = (index: number) => {
    if (players.length <= 2) {
      alert("ต้องการผู้เล่นอย่างน้อย 2 คนครับ");
      return;
    }
    const updated = players.filter((_, i) => i !== index);
    setPlayers(updated);
  };

  // Generate and Shuffle Deck
  const initializeGame = () => {
    if (players.length < 2) {
      alert("ต้องการผู้เล่นอย่างน้อย 2 คนเพื่อเริ่มเกมครับ");
      return;
    }

    // Create deck of 52 cards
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
    const tempDeck: Card[] = [];

    ranks.forEach((rank) => {
      suits.forEach((suit) => {
        const rule = customRules[rank];
        tempDeck.push({
          id: `${rank}-${suit}`,
          rank,
          suit,
          ruleTitle: rule.title,
          ruleDesc: rule.desc,
          actionType: rule.actionType,
        });
      });
    });

    const fairDeck = buildFairDeck(tempDeck);

    setDeck(fairDeck);
    setDiscardPile([]);
    setCurrentCard(null);
    setKingsCount(0);
    setAngelCards({});
    setActivePlayerIndex(0);
    setActiveMates([]);
    setActiveJackRules([]);
    setQuestionMaster(null);
    setGameState("playing");
  };

  // Draw a card
  const handleDrawCard = (
    playerIndex = activePlayerIndex,
    sourceDeck = deck,
  ) => {
    if (sourceDeck.length === 0) {
      setGameState("gameover");
      return;
    }

    const nextDeck = [...sourceDeck];
    const card = nextDeck.pop()!;

    setCurrentCard(card);
    setDeck(nextDeck);
    setIsCardModalOpen(true);
    setIsCardFlipped(false);

    // Reset inputs for card actions
    setSelectedMate("");
    setNewCustomJackRule("");

    // Trigger flip animation after short delay
    setTimeout(() => {
      setIsCardFlipped(true);

      // If it's a King, increment King's Cup count
      if (card.rank === "K") {
        const nextKingsCount = kingsCount + 1;
        setKingsCount(nextKingsCount);

        // The fourth King ends King's Cup mode after the card is dismissed.
        if (gameMode === "kings-cup" && nextKingsCount === 4) {
          setFourthKingLoser(players[playerIndex]);
          // Wait for player to view card, then they will dismiss and trigger gameover
        }
      }

      // The drinking preset's 8 is an angel card that the drawer can keep.
      if (card.rank === "8" && card.actionType === "game") {
        const playerName = players[playerIndex];
        setAngelCards((currentCards) => ({
          ...currentCards,
          [playerName]: (currentCards[playerName] ?? 0) + 1,
        }));
      }

      // If it's a Queen, set active Question Master immediately
      if (card.rank === "Q") {
        setQuestionMaster(players[playerIndex]);
      }
    }, 300);
  };

  const handleDismissCardModal = () => {
    setIsCardModalOpen(false);
  };

  // Dismiss drawn card modal and finalize actions
  const handleCloseCardModal = (openMiniGame = true) => {
    if (!currentCard) return;
    if (currentCard.actionType === "mate" && !selectedMate) return;

    const startsMiniGame =
      currentCard.rank === "6" && rulePreset === "drinking";

    // Apply special actions
    if (currentCard.actionType === "mate" && selectedMate) {
      const activePlayer = players[activePlayerIndex];
      setActiveMates((currentMates) => {
        const availableMates =
          buddyMode === "replace"
            ? currentMates.filter(
                (mate) => mate.p1 !== activePlayer && mate.p2 !== activePlayer,
              )
            : currentMates;
        return [...availableMates, { p1: activePlayer, p2: selectedMate }];
      });
    }

    if (currentCard.rank === "J" && newCustomJackRule.trim()) {
      // Add custom rule
      setActiveJackRules([
        ...activeJackRules,
        `คุณ ${players[activePlayerIndex]} สั่ง: ${newCustomJackRule.trim()}`,
      ]);
    }

    // Keep the drawer with the card so the round summary can group cards by player.
    const drawnCard = {
      ...currentCard,
      drawnBy: players[activePlayerIndex],
    };
    setDiscardPile((currentPile) => [drawnCard, ...currentPile]);
    setCurrentCard(null);

    // King's Cup ends at the fourth King; full-deck mode ends when no cards remain.
    if (gameMode === "kings-cup" && kingsCount === 4) {
      setIsCardModalOpen(false);
      setGameState("gameover");
      return;
    }

    if (gameMode === "full-deck" && deck.length === 0) {
      if (startsMiniGame && openMiniGame) {
        setIsCardModalOpen(false);
        setMiniGameEndsRound(true);
        setIsMiniGameOpen(true);
        return;
      }
      setIsCardModalOpen(false);
      setGameState("gameover");
      return;
    }

    if (startsMiniGame && openMiniGame) {
      setIsCardModalOpen(false);
      setMiniGameEndsRound(false);
      setIsMiniGameOpen(true);
      return;
    }

    // Keep turns in the declared player order while the deck remains randomized.
    const nextPlayerIndex = (activePlayerIndex + 1) % players.length;
    setActivePlayerIndex(nextPlayerIndex);
    handleDrawCard(nextPlayerIndex, deck);
  };

  const handleFinishMiniGame = () => {
    setIsMiniGameOpen(false);
    setSelectedMiniGame(null);
    if (miniGameEndsRound) {
      setMiniGameEndsRound(false);
      setGameState("gameover");
      return;
    }

    const nextPlayerIndex = (activePlayerIndex + 1) % players.length;
    setActivePlayerIndex(nextPlayerIndex);
    handleDrawCard(nextPlayerIndex, deck);
  };

  const startCountingGame = () => {
    setCountingNumber(0);
    setCountingLoser("");
    setCountingTargetVisible(false);
    setCountingStarted(true);
  };

  const countNumbers = (amount: number) => {
    if (!countingStarted || countingLoser) return;
    const nextNumber = countingNumber + amount;
    if (nextNumber >= countingTarget) {
      setCountingNumber(nextNumber);
      setCountingLoser(players[activePlayerIndex]);
      return;
    }
    setCountingNumber(nextNumber);
    setActivePlayerIndex((activePlayerIndex + 1) % players.length);
  };

  const openMiniGame = (miniGame: MiniGame) => {
    setSelectedMiniGame(miniGame);
    setCountingNumber(0);
    setCountingStarted(false);
    setCountingTargetVisible(false);
    setCountingLoser("");
    setMathQuestion({
      left: 8,
      right: 7,
      operator: "+",
      answer: 15,
      options: [15, 14, 16, 17],
    });
    setMathTimeLeft(5);
    setMathScore(0);
    setMathGameStarted(false);
    setMathGameOver(false);
    setMathPenalty("");
  };

  const createMathQuestion = (): MathQuestion => {
    const operator = (["+", "-", "×"] as const)[randomMathInt(3)];
    const first = randomMathInt(operator === "×" ? 12 : 20) + 1;
    const second = randomMathInt(operator === "×" ? 12 : 20) + 1;
    const left = operator === "-" ? Math.max(first, second) : first;
    const right = operator === "-" ? Math.min(first, second) : second;
    const answer =
      operator === "+"
        ? left + right
        : operator === "-"
          ? left - right
          : left * right;

    // 1. สุ่มสร้างตัวเลือกหลอก 3 ข้อที่ไม่ซ้ำกัน และไม่ซ้ำกับคำตอบจริง
    const wrongOptions = new Set<number>();
    // สุ่มระยะห่างตั้งแต่ -5 ถึง +5 (ยกเว้น 0) เพื่อไม่ให้เกิด Pattern เรียงลำดับ
    while (wrongOptions.size < 3) {
      const offset = randomMathInt(10) - 5 || 1; // สุ่ม -5 ถึง +5 (ถ้าได้ 0 ให้เป็น 1)
      const wrongVal = answer + offset;

      if (wrongVal >= 0 && wrongVal !== answer) {
        wrongOptions.add(wrongVal);
      }
    }

    // 2. รวมคำตอบจริงและตัวเลือกหลอกเข้าอาเรย์เดียวกัน (4 ข้อ)
    const options = [answer, ...Array.from(wrongOptions)];

    // 3. สับเปลี่ยนตำแหน่งด้วย Fisher-Yates Shuffle (สุ่มสมบูรณ์แบบ ไร้ Pattern)
    for (let i = options.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [options[i], options[j]] = [options[j], options[i]];
    }

    return { left, right, operator, answer, options };
  };

  useEffect(() => {
    if (selectedMiniGame !== "math-blitz" || !mathGameStarted || mathGameOver)
      return;
    const timer = window.setInterval(() => {
      setMathTimeLeft((current) => {
        if (current <= 0.1) {
          setMathGameOver(true);
          setMathPenalty("ตอบไม่ทัน! ดื่ม 1 อึก 🍺");
          return 0;
        }
        return Math.round((current - 0.1) * 10) / 10;
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [mathGameOver, mathGameStarted, selectedMiniGame]);

  const startMathGame = () => {
    setMathQuestion(createMathQuestion());
    setMathTimeLeft(5);
    setMathScore(0);
    setMathPenalty("");
    setMathGameOver(false);
    setMathGameStarted(true);
  };

  const answerMathQuestion = (answer: number) => {
    if (!mathGameStarted || mathGameOver) return;
    if (answer !== mathQuestion.answer) {
      setMathGameOver(true);
      setMathPenalty("ตอบผิด! ดื่มคู่กับคนซ้ายมือ 🥂");
      return;
    }
    setMathScore((score) => score + 1);
    setMathQuestion(createMathQuestion());
    setMathTimeLeft(5);
  };

  // Reset/Restart Game
  const handleRestart = () => {
    setGameState("setup");
    setDeck([]);
    setDiscardPile([]);
    setCurrentCard(null);
    setKingsCount(0);
    setAngelCards({});
    setActivePlayerIndex(0);
  };

  const handleUseAngelCard = (playerName: string) => {
    setAngelCards((currentCards) => {
      const remaining = currentCards[playerName] ?? 0;
      if (remaining <= 1) {
        const nextCards = { ...currentCards };
        delete nextCards[playerName];
        return nextCards;
      }
      return { ...currentCards, [playerName]: remaining - 1 };
    });
  };

  // Get active mates for current player
  const getActiveMatesText = () => {
    const current = players[activePlayerIndex];
    const mates = activeMates
      .filter((m) => m.p1 === current || m.p2 === current)
      .map((m) => (m.p1 === current ? m.p2 : m.p1));

    if (mates.length === 0) return null;
    return `บัดดี้ของคุณ: ${mates.join(", ")} (อย่าลืมดื่มพร้อมกันนะ!)`;
  };

  const getCardsForPlayer = (playerName: string) =>
    discardPile.filter((card) => card.drawnBy === playerName);

  const getKingsForPlayer = (playerName: string) =>
    getCardsForPlayer(playerName).filter((card) => card.rank === "K");

  const selectedCatalogMiniGame = miniGames.find(
    (game) => game.id === selectedMiniGame,
  );

  return (
    <Box sx={{ py: 3, maxWidth: 1000, mx: "auto" }}>
      {/* HEADER SECTION */}
      <Box
        sx={{
          mb: 4,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Box>
          <Typography
            variant="h3"
            sx={{
              fontSize: { xs: "2.0rem", md: "2.6rem" },
              fontWeight: 900,
              fontFamily: "Outfit, sans-serif",
              background: "linear-gradient(45deg, #ec4899 30%, #8b5cf6 90%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              mb: 1,
              display: "flex",
              alignItems: "center",
              gap: 1.5,
              textShadow: "0 0 20px rgba(236, 72, 153, 0.3)",
            }}
          >
            <LocalBarIcon
              sx={{
                fontSize: "2.5rem",
                color: "#ec4899",
                filter: "drop-shadow(0 0 8px #ec4899)",
              }}
            />
            DRUNK DECK 🍻
          </Typography>
          <Typography
            variant="body2"
            sx={{
              color: colors.textSecondary,
              fontFamily: "Inter, sans-serif",
            }}
          >
            เกมการ์ดวงเหล้า ดริ๊งก์ปาร์ตี้สุดมันส์
            ปลุกกระแสปาร์ตี้ของคุณให้สนุกกว่าเดิม
          </Typography>
        </Box>

        {gameState === "playing" && (
          <Space>
            <Tooltip title="ประวัติการจั่วไพ่">
              <AntButton
                type="text"
                shape="circle"
                icon={
                  <HistoryIcon style={{ fontSize: 22, color: colors.text }} />
                }
                onClick={() => setIsHistoryDrawerOpen(true)}
              />
            </Tooltip>
            <AntButton
              type="primary"
              danger
              icon={<RefreshIcon />}
              onClick={handleRestart}
              style={{ borderRadius: 8 }}
            >
              เริ่มใหม่
            </AntButton>
          </Space>
        )}
      </Box>

      {/* SETUP PHASE SCREEN */}
      {gameState === "setup" && (
        <Paper
          elevation={0}
          sx={{
            p: { xs: 3, md: 5 },
            backgroundColor: shellBackground,
            backdropFilter: "blur(12px)",
            border: `1px solid ${shellBorder}`,
            borderRadius: 4,
            boxShadow: isDark
              ? "0 8px 32px 0 rgba(0, 0, 0, 0.37)"
              : "0 8px 32px 0 rgba(148, 163, 184, 0.18)",
            position: "relative",
            overflow: "hidden",
          }}
        >
          {/* Neon Glow Effects */}
          <Box
            sx={{
              position: "absolute",
              top: -100,
              right: -100,
              width: 300,
              height: 300,
              borderRadius: "50%",
              background:
                "radial-gradient(circle, rgba(236,72,153,0.15) 0%, rgba(0,0,0,0) 70%)",
              filter: "blur(40px)",
              pointerEvents: "none",
            }}
          />
          <Box
            sx={{
              position: "absolute",
              bottom: -100,
              left: -100,
              width: 300,
              height: 300,
              borderRadius: "50%",
              background:
                "radial-gradient(circle, rgba(139,92,246,0.15) 0%, rgba(0,0,0,0) 70%)",
              filter: "blur(40px)",
              pointerEvents: "none",
            }}
          />

          <Grid container spacing={4}>
            {/* Game mode selection */}
            <Grid size={{ xs: 12 }}>
              <FormControl fullWidth>
                <InputLabel
                  id="game-mode-label"
                  sx={{ color: colors.textSecondary }}
                >
                  รูปแบบเกม
                </InputLabel>
                <Select
                  labelId="game-mode-label"
                  value={gameMode}
                  label="รูปแบบเกม"
                  onChange={(e) => setGameMode(e.target.value as GameMode)}
                  sx={{
                    color: colors.text,
                    borderRadius: "8px",
                    // backgroundColor: "rgba(0,0,0,0.2)",
                    "& .MuiOutlinedInput-notchedOutline": {
                      borderColor: colors.border,
                    },
                    "&:hover .MuiOutlinedInput-notchedOutline": {
                      borderColor: colors.primary,
                    },
                  }}
                >
                  <MenuItem value="kings-cup">
                    King&apos;s Cup: จบเมื่อเปิดได้ราชาครบ 4 ใบ
                  </MenuItem>
                  <MenuItem value="full-deck">
                    จั่วจนหมดสำรับ: เล่นต่อจนครบ 52 ใบ
                  </MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid size={{ xs: 12 }}>
              <FormControl fullWidth>
                <InputLabel
                  id="rule-preset-label"
                  sx={{ color: colors.textSecondary }}
                >
                  ชุดกฎพื้นฐาน
                </InputLabel>
                <Select
                  labelId="rule-preset-label"
                  value={rulePreset}
                  label="ชุดกฎพื้นฐาน"
                  onChange={(e) => {
                    const preset = e.target.value as RulePreset;
                    setRulePreset(preset);
                    setCustomRules(createCustomRules(preset));
                  }}
                  sx={{
                    color: colors.text,
                    borderRadius: "8px",
                    // backgroundColor: "rgba(0,0,0,0.2)",
                    "& .MuiOutlinedInput-notchedOutline": {
                      borderColor: colors.border,
                    },
                    "&:hover .MuiOutlinedInput-notchedOutline": {
                      borderColor: colors.primary,
                    },
                  }}
                >
                  <MenuItem value="standard">
                    กฎมาตรฐาน: มีกิจกรรมและกฎพิเศษครบ
                  </MenuItem>
                  <MenuItem value="drinking">
                    กฎพื้นฐานเน้นดื่ม: มีเฉพาะดื่มและเกมในวง
                  </MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid size={{ xs: 12 }}>
              <FormControl fullWidth>
                <InputLabel
                  id="buddy-mode-label"
                  sx={{ color: colors.textSecondary }}
                >
                  รูปแบบบัดดี้
                </InputLabel>
                <Select
                  labelId="buddy-mode-label"
                  value={buddyMode}
                  label="รูปแบบบัดดี้"
                  onChange={(e) => setBuddyMode(e.target.value as BuddyMode)}
                  sx={{
                    color: colors.text,
                    borderRadius: "8px",
                    // backgroundColor: "rgba(0,0,0,0.2)",
                    "& .MuiOutlinedInput-notchedOutline": {
                      borderColor: colors.border,
                    },
                    "&:hover .MuiOutlinedInput-notchedOutline": {
                      borderColor: colors.primary,
                    },
                  }}
                >
                  <MenuItem value="replace">
                    เลือกบัดดี้ใหม่ทุกครั้ง (เหมาะกับวงน้อยกว่า 10 คน)
                  </MenuItem>
                  <MenuItem value="stack">
                    แบบเดิม: สะสมบัดดี้หลายคู่ได้
                  </MenuItem>
                </Select>
              </FormControl>
            </Grid>

            {/* Player List Registration */}
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography
                variant="h5"
                sx={{
                  fontWeight: 700,
                  fontFamily: "Outfit, sans-serif",
                  color: colors.text,
                  mb: 3,
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                }}
              >
                <GroupAddIcon sx={{ color: colors.primary }} />
                สมาชิกในวงเหล้า ({players.length} คน)
              </Typography>

              <Box sx={{ display: "flex", gap: 1, mb: 3 }}>
                <TextField
                  fullWidth
                  variant="outlined"
                  label="กรอกชื่อเพื่อน..."
                  value={newPlayerName}
                  onChange={(e) => setNewPlayerName(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && handleAddPlayer()}
                  size="small"
                  sx={{
                    "& .MuiOutlinedInput-root": {
                      color: "#fff",
                      borderRadius: "8px",
                      "& fieldset": { borderColor: colors.border },
                      "&:hover fieldset": { borderColor: colors.primary },
                    },
                  }}
                />
                <MuiButton
                  variant="contained"
                  onClick={handleAddPlayer}
                  startIcon={<AddIcon />}
                  sx={{
                    borderRadius: "8px",
                    px: 3,
                    background:
                      "linear-gradient(135deg, #6366f1 0%, #4338ca 100%)",
                    "&:hover": {
                      background:
                        "linear-gradient(135deg, #4f46e5 0%, #3730a3 100%)",
                    },
                  }}
                >
                  เพิ่ม
                </MuiButton>
              </Box>

              {/* Player list scrollbox */}
              <Box
                sx={{
                  maxHeight: 240,
                  overflowY: "auto",
                  pr: 1,
                  "&::-webkit-scrollbar": { width: "4px" },
                  "&::-webkit-scrollbar-thumb": {
                    backgroundColor: colors.border,
                    borderRadius: "4px",
                  },
                }}
              >
                <List sx={{ py: 0 }}>
                  {players.map((name, index) => (
                    <ListItem
                      key={index}
                      sx={{
                        mb: 1,
                        borderRadius: "8px",
                        backgroundColor: "rgba(255,255,255,0.03)",
                        border: `1px solid rgba(255,255,255,0.05)`,
                        "&:hover": {
                          backgroundColor: "rgba(255,255,255,0.06)",
                        },
                      }}
                    >
                      <ListItemText>
                        <Typography
                          sx={{
                            fontFamily: "Inter, sans-serif",
                            fontWeight: 600,
                            color: colors.text,
                          }}
                        >
                          {name}
                        </Typography>
                      </ListItemText>
                      <ListItemSecondaryAction>
                        <IconButton
                          edge="end"
                          aria-label="delete"
                          onClick={() => handleRemovePlayer(index)}
                          size="small"
                          sx={{ color: colors.error }}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </ListItemSecondaryAction>
                    </ListItem>
                  ))}
                </List>
              </Box>

              <Box sx={{ mt: 3, display: "flex", gap: 2 }}>
                <MuiButton
                  variant="outlined"
                  onClick={handleAutoFill}
                  startIcon={<AutoAwesomeIcon />}
                  sx={{
                    borderRadius: "8px",
                    flexGrow: 1,
                    color: colors.textSecondary,
                    borderColor: colors.border,
                  }}
                >
                  สุ่มชื่อผู้เล่นด่วน
                </MuiButton>
              </Box>
            </Grid>

            {/* Custom Rules Config Preview */}
            <Grid
              size={{ xs: 12, md: 6 }}
              sx={{ display: "flex", flexDirection: "column" }}
            >
              <Typography
                variant="h5"
                sx={{
                  fontWeight: 700,
                  fontFamily: "Outfit, sans-serif",
                  color: colors.text,
                  mb: 3,
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                }}
              >
                <GavelIcon sx={{ color: "#ec4899" }} />
                สำรับกฎการ์ด
              </Typography>

              <Typography
                variant="body2"
                sx={{ color: colors.textSecondary, mb: 3, lineHeight: 1.6 }}
              >
                คุณสามารถปรับแต่งกติกาของการ์ดแต่ละใบได้ เช่น เปลี่ยนการ์ด A จาก
                "ขวาขยับดริ๊งก์"
                เป็นอย่างอื่นตามที่กลุ่มเพื่อนคุณตกลงกันได้ทันที
              </Typography>

              {/* Card customizer preview box */}
              <Box
                sx={{
                  p: 2.5,
                  borderRadius: "12px",
                  backgroundColor: "rgba(236, 72, 153, 0.05)",
                  border: "1px dashed rgba(236, 72, 153, 0.25)",
                  mb: 4,
                  flexGrow: 1,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                  alignItems: "center",
                  textAlign: "center",
                }}
              >
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 700,
                    color: "#ec4899",
                    mb: 1,
                    fontFamily: "Outfit, sans-serif",
                  }}
                >
                  แก้ไขกฎดริ๊งก์ปาร์ตี้ของคุณเอง
                </Typography>
                <Typography
                  variant="caption"
                  sx={{ color: colors.textSecondary, mb: 2, maxWidth: 300 }}
                >
                  ปรับแต่งบทลงโทษ ความแรง หรือกติกาเพี้ยนๆ
                  ก่อนที่จะเริ่มสับกองไพ่
                </Typography>
                <AntButton
                  type="primary"
                  onClick={() => setIsRulesCustomizerOpen(true)}
                  style={{
                    backgroundColor: "#ec4899",
                    borderColor: "#ec4899",
                    borderRadius: 8,
                    fontWeight: 600,
                  }}
                >
                  ตั้งค่ากฎในสำรับการ์ด
                </AntButton>
              </Box>

              {/* Start game button */}
              <MuiButton
                variant="contained"
                size="large"
                fullWidth
                onClick={initializeGame}
                startIcon={<PlayArrowIcon />}
                disabled={players.length < 2}
                sx={{
                  py: 1.8,
                  fontSize: "1.1rem",
                  fontWeight: 800,
                  borderRadius: "12px",
                  boxShadow: "0 4px 20px rgba(139, 92, 246, 0.4)",
                  background:
                    "linear-gradient(45deg, #ec4899 30%, #8b5cf6 90%)",
                  "&:hover": {
                    background:
                      "linear-gradient(45deg, #db2777 30%, #7c3aed 90%)",
                  },
                  "&.Mui-disabled": {
                    backgroundColor: "rgba(255,255,255,0.05)",
                    color: "rgba(255,255,255,0.3)",
                  },
                }}
              >
                เข้าสู่วงเหล้า สับไพ่!
              </MuiButton>
            </Grid>
          </Grid>
        </Paper>
      )}

      {/* GAME BOARD SCREEN */}
      {gameState === "playing" && (
        <Grid container spacing={4}>
          {/* Control board & active stats */}
          <Grid size={{ xs: 12 }} sx={{ order: { xs: 1, md: 2 } }}>
            <Box
              sx={{
                display: "flex",
                flexDirection: "row",
                flexWrap: "wrap",
                gap: 3,
                alignItems: "stretch",
                "& > *": {
                  flex: "1 1 220px",
                  minWidth: { xs: "100%", sm: 220 },
                },
              }}
            >
              {/* Active Player Card */}
              <AntCard
                styles={{
                  body: {
                    padding: 20,
                    background:
                      "linear-gradient(135deg, rgba(236,72,153,0.1) 0%, rgba(139,92,246,0.1) 100%)",
                    border: "1px solid rgba(236, 72, 153, 0.2)",
                  },
                }}
                style={{ borderRadius: 12, overflow: "hidden" }}
              >
                <Typography
                  variant="overline"
                  sx={{
                    color: "#ec4899",
                    fontWeight: 800,
                    letterSpacing: "2px",
                    display: "block",
                    mb: 0.5,
                  }}
                >
                  เทิร์นของ
                </Typography>
                <Typography
                  variant="h4"
                  sx={{
                    fontFamily: "Outfit, sans-serif",
                    fontWeight: 900,
                    color: colors.text,
                    mb: 1.5,
                    textShadow: "0 0 10px rgba(255,255,255,0.2)",
                  }}
                >
                  👉 คุณ {players[activePlayerIndex]}
                </Typography>

                {getActiveMatesText() && (
                  <Tag
                    color="purple"
                    style={{
                      padding: "6px 12px",
                      fontSize: "0.85rem",
                      fontWeight: 600,
                      width: "100%",
                      whiteSpace: "normal",
                      height: "auto",
                      marginBottom: 12,
                    }}
                  >
                    <LinkIcon style={{ marginRight: 6 }} />
                    {getActiveMatesText()}
                  </Tag>
                )}

                {questionMaster && (
                  <Tag
                    color="pink"
                    style={{
                      padding: "4px 10px",
                      fontSize: "0.75rem",
                      fontWeight: 600,
                    }}
                  >
                    👑 Question Master ตอนนี้: คุณ {questionMaster}
                  </Tag>
                )}
              </AntCard>

              {/* Angel 8 dashboard */}
              <Paper
                sx={{
                  p: 2.5,
                  backgroundColor: "rgba(250, 204, 21, 0.06)",
                  border: "1px solid rgba(250, 204, 21, 0.24)",
                }}
              >
                <Typography
                  variant="subtitle2"
                  sx={{
                    fontFamily: "Outfit, sans-serif",
                    fontWeight: 700,
                    mb: 1.5,
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                  }}
                >
                  👼 การ์ดนางฟ้า 8
                </Typography>
                <Typography
                  variant="caption"
                  sx={{
                    color: colors.textSecondary,
                    display: "block",
                    mb: 1.5,
                  }}
                >
                  ใช้เพื่อรอดจากการดื่ม 1 ครั้ง หรือขอพักเข้าห้องน้ำ
                </Typography>
                {Object.entries(angelCards).length === 0 ? (
                  <Typography
                    variant="body2"
                    sx={{
                      color: colors.textSecondary,
                      textAlign: "center",
                      py: 1,
                    }}
                  >
                    ยังไม่มีใครถือการ์ดนางฟ้า
                  </Typography>
                ) : (
                  <Box
                    sx={{ display: "flex", flexDirection: "column", gap: 1 }}
                  >
                    {Object.entries(angelCards).map(([playerName, count]) => (
                      <Box
                        key={playerName}
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 1,
                          p: 1,
                          borderRadius: "8px",
                          backgroundColor: "rgba(255,255,255,0.04)",
                        }}
                      >
                        <Typography
                          variant="body2"
                          sx={{ color: colors.text, fontWeight: 700 }}
                        >
                          {playerName}{" "}
                          <span style={{ color: "#facc15" }}>× {count}</span>
                        </Typography>
                        <MuiButton
                          size="small"
                          variant="contained"
                          onClick={() => handleUseAngelCard(playerName)}
                          sx={{
                            minWidth: 82,
                            borderRadius: "6px",
                            backgroundColor: "#eab308",
                            color: "#1c1917",
                            fontWeight: 800,
                            "&:hover": { backgroundColor: "#ca8a04" },
                          }}
                        >
                          ใช้ 8
                        </MuiButton>
                      </Box>
                    ))}
                  </Box>
                )}
              </Paper>

              {/* King status dashboard */}
              <Paper
                sx={{
                  p: 2.5,
                  backgroundColor: "rgba(245, 158, 11, 0.06)",
                  border: "1px solid rgba(245, 158, 11, 0.24)",
                }}
              >
                <Typography
                  variant="subtitle2"
                  sx={{
                    fontFamily: "Outfit, sans-serif",
                    fontWeight: 700,
                    mb: 1.5,
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                  }}
                >
                  👑 สถานะไพ่ K ({kingsCount}/4)
                </Typography>
                <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                  {players
                    .map((playerName) => ({
                      playerName,
                      playerKings: getKingsForPlayer(playerName),
                    }))
                    .filter(({ playerKings }) => playerKings.length > 0)
                    .map(({ playerName, playerKings }) => (
                      <Box
                        key={playerName}
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 1,
                          p: 1,
                          borderRadius: "8px",
                          backgroundColor: "rgba(255,255,255,0.04)",
                        }}
                      >
                        <Typography
                          variant="body2"
                          sx={{ color: colors.text, fontWeight: 700 }}
                        >
                          {playerName}
                        </Typography>
                        <Typography
                          variant="caption"
                          sx={{
                            color: "#f59e0b",
                            fontWeight: 800,
                          }}
                        >
                          {`${playerKings.length} ใบ: ${playerKings.map((card) => `${card.rank}${SUIT_SYMBOLS[card.suit]}`).join(", ")}`}
                        </Typography>
                      </Box>
                    ))}
                  {kingsCount === 0 && (
                    <Typography
                      variant="body2"
                      sx={{
                        color: colors.textSecondary,
                        textAlign: "center",
                        py: 1,
                      }}
                    >
                      ยังไม่มีผู้เล่นได้ K
                    </Typography>
                  )}
                </Box>
              </Paper>

              {/* King's Cup Level Meter */}
              <Paper
                sx={{
                  p: 2.5,
                  backgroundColor: "rgba(245, 158, 11, 0.06)",
                  borderColor: "rgba(255,255,255,0.06)",
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    mb: 1.5,
                  }}
                >
                  <Typography
                    variant="subtitle2"
                    sx={{
                      fontFamily: "Outfit, sans-serif",
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      gap: 1,
                    }}
                  >
                    🏆 แก้วพระราชา (King's Cup)
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      color: "#ec4899",
                      fontWeight: 800,
                      fontSize: "0.9rem",
                    }}
                  >
                    {kingsCount} / 4 ใบ
                  </Typography>
                </Box>
                <Progress
                  percent={kingsCount * 25}
                  status="active"
                  strokeColor={{
                    "0%": "#8b5cf6",
                    "100%": "#ec4899",
                  }}
                  showInfo={false}
                  trailColor="rgba(255,255,255,0.05)"
                  style={{ marginBottom: 16 }}
                />
                <Typography
                  variant="caption"
                  sx={{
                    color: colors.textSecondary,
                    display: "block",
                    lineHeight: 1.4,
                  }}
                >
                  {kingsCount === 0 &&
                    "ยังไม่เจอราชา รีบทำคะแนนและเติมเครื่องดื่มลงแก้วกลางกันเลย!"}
                  {kingsCount === 1 &&
                    "ราชาปรากฏตัวแล้ว 1 ใบ! เทแก้วกลางลงไป 1/3 แก้ว"}
                  {kingsCount === 2 &&
                    "ราชาออก 2 ใบแล้ว! วงเริ่มขลัง เครื่องดื่มเริ่มเพิ่มขึ้น"}
                  {kingsCount === 3 &&
                    "ใบที่ 3 แล้ว! คิงใบถัดไปเตรียมล้างคอรอดริ๊งก์แก้วกลางทั้งหมดเลย!"}
                  {kingsCount === 4 &&
                    "คิงใบที่ 4 ครบ! สิ้นสุดเกมการจั่วดริ๊งก์ใหญ่"}
                </Typography>
              </Paper>

              {/* Special Status Panel */}
              <Paper
                sx={{
                  p: 2.5,
                  backgroundColor: "rgba(245, 158, 11, 0.06)",
                  borderColor: "rgba(255,255,255,0.06)",
                }}
              >
                <Typography
                  variant="subtitle2"
                  sx={{
                    fontFamily: "Outfit, sans-serif",
                    fontWeight: 700,
                    mb: 2,
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                  }}
                >
                  ✨ สถานะพิเศษในวงตอนนี้
                </Typography>

                {/* Q - Question Master Status */}
                <Box
                  sx={{
                    mb: 2,
                    p: 1.5,
                    borderRadius: "8px",
                    backgroundColor: "rgba(236, 72, 153, 0.05)",
                    border: "1px solid rgba(236, 72, 153, 0.15)",
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{
                      color: "#ec4899",
                      fontWeight: 800,
                      display: "block",
                      mb: 0.5,
                    }}
                  >
                    👑 Question Master (ห้ามตอบคำถามคนนี้!)
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{ color: colors.text, fontWeight: 700 }}
                  >
                    {questionMaster
                      ? `คุณ ${questionMaster}`
                      : "ยังไม่มีใครครอบครอง"}
                  </Typography>
                </Box>

                {/* 5 - Buddy Mates Status */}
                <Box
                  sx={{
                    p: 1.5,
                    borderRadius: "8px",
                    backgroundColor: "rgba(168, 85, 247, 0.05)",
                    border: "1px solid rgba(168, 85, 247, 0.15)",
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{
                      color: "#a855f7",
                      fontWeight: 800,
                      display: "block",
                      mb: 0.5,
                    }}
                  >
                    🔗 บัดดี้คู่หู (ดื่มคู่กัน)
                  </Typography>
                  {activeMates.length === 0 ? (
                    <Typography
                      variant="body2"
                      sx={{ color: colors.textSecondary, fontSize: "0.85rem" }}
                    >
                      ยังไม่มีคู่บัดดี้ในขณะนี้
                    </Typography>
                  ) : (
                    <Box
                      sx={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 0.75,
                      }}
                    >
                      {activeMates.map((mate, idx) => (
                        <Typography
                          key={idx}
                          variant="body2"
                          sx={{
                            color: colors.text,
                            fontWeight: 600,
                            display: "flex",
                            alignItems: "center",
                            gap: 0.75,
                            fontSize: "0.85rem",
                          }}
                        >
                          <span>คุณ {mate.p1}</span>
                          <span style={{ color: "#a855f7" }}>🔗</span>
                          <span>คุณ {mate.p2}</span>
                        </Typography>
                      ))}
                    </Box>
                  )}
                </Box>
              </Paper>

              {/* Active Rules List */}
              <Paper
                sx={{
                  p: 2.5,
                  backgroundColor: "rgba(245, 158, 11, 0.06)",
                  borderColor: "rgba(255,255,255,0.06)",
                }}
              >
                <Typography
                  variant="subtitle2"
                  sx={{
                    fontFamily: "Outfit, sans-serif",
                    fontWeight: 700,
                    mb: 1.5,
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                  }}
                >
                  ⚖️ กฎเหล็กที่ใช้งานอยู่ ({activeJackRules.length})
                </Typography>

                {activeJackRules.length === 0 ? (
                  <Typography
                    variant="caption"
                    sx={{
                      color: colors.textSecondary,
                      display: "block",
                      textAlign: "center",
                      py: 2,
                    }}
                  >
                    ยังไม่มีการตั้งกฎใหม่ในรอบนี้ (สะสมไพ่ Jack เพื่อตั้งกฎ)
                  </Typography>
                ) : (
                  <Box
                    sx={{
                      maxHeight: 150,
                      overflowY: "auto",
                      "&::-webkit-scrollbar": { width: "4px" },
                    }}
                  >
                    <List dense sx={{ py: 0 }}>
                      {activeJackRules.map((rule, idx) => (
                        <ListItem
                          key={idx}
                          sx={{
                            p: 0.5,
                            borderBottom: "1px solid rgba(255,255,255,0.02)",
                          }}
                        >
                          <ListItemText>
                            <Typography
                              sx={{
                                fontFamily: "Inter, sans-serif",
                                fontSize: "0.8rem",
                                color: "#84cc16",
                                fontWeight: 500,
                              }}
                            >
                              {rule}
                            </Typography>
                          </ListItemText>
                        </ListItem>
                      ))}
                    </List>
                  </Box>
                )}
              </Paper>
            </Box>
          </Grid>

          {/* Card drawing board */}
          <Grid size={{ xs: 12 }} sx={{ order: { xs: 0, md: 1 } }}>
            <Paper
              elevation={0}
              sx={{
                p: { xs: 3, md: 6 },
                backgroundColor: isDark
                  ? "rgba(17, 24, 39, 0.4)"
                  : "rgba(255,255,255,0.72)",
                backdropFilter: "blur(10px)",
                border: `1px solid ${shellBorder}`,
                borderRadius: 4,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                minHeight: 450,
                position: "relative",
                mx: "auto",
              }}
            >
              {/* Deck representation stack */}
              <Box
                sx={{
                  mb: 6,
                  position: "relative",
                  width: 200,
                  height: 280,
                  cursor: "pointer",
                }}
                onClick={() => handleDrawCard()}
              >
                {/* Visual stacked cards effect */}
                {[...Array(Math.min(5, Math.ceil(deck.length / 5)))].map(
                  (_, idx) => (
                    <Box
                      key={idx}
                      sx={{
                        position: "absolute",
                        top: -idx * 4,
                        left: idx * 2,
                        width: "100%",
                        height: "100%",
                        backgroundColor: colors.paper,
                        borderRadius: "16px",
                        border: `1px solid ${colors.border}`,
                        boxShadow: `${idx * 2}px ${idx * 3}px 10px rgba(0,0,0,0.4)`,
                        zIndex: 10 - idx,
                        pointerEvents: "none",
                      }}
                    />
                  ),
                )}

                {/* Top card deck back face */}
                <Box
                  sx={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: "100%",
                    background:
                      "linear-gradient(135deg, #3b0764 0%, #1e1b4b 50%, #030712 100%)",
                    borderRadius: "16px",
                    border: `2px solid rgba(236, 72, 153, 0.4)`,
                    boxShadow: "0 10px 25px rgba(236, 72, 153, 0.25)",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    zIndex: 12,
                    transition: "all 0.2s ease-in-out",
                    "&:hover": {
                      transform: "translateY(-8px) scale(1.02)",
                      boxShadow:
                        "0 15px 35px rgba(236, 72, 153, 0.5), 0 0 15px rgba(139, 92, 246, 0.4)",
                      borderColor: "rgba(236, 72, 153, 0.8)",
                    },
                  }}
                >
                  <LocalBarIcon
                    sx={{
                      fontSize: "3rem",
                      color: "#ec4899",
                      mb: 2,
                      filter: "drop-shadow(0 0 10px rgba(236, 72, 153, 0.6))",
                    }}
                  />
                  <Typography
                    variant="h6"
                    sx={{
                      fontFamily: "Outfit, sans-serif",
                      fontWeight: 900,
                      color: colors.text,
                      tracking: "1px",
                      textShadow: "0 0 5px rgba(255,255,255,0.5)",
                    }}
                  >
                    TAP TO DRAW
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ color: colors.textSecondary, mt: 1, fontWeight: 600 }}
                  >
                    {deck.length} ใบที่เหลืออยู่
                  </Typography>
                </Box>
              </Box>

              <Typography
                variant="h6"
                sx={{
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 500,
                  color: colors.textSecondary,
                }}
              >
                ผู้เล่นถัดไปจั่วการ์ด:{" "}
                <strong style={{ color: "#ec4899" }}>
                  {players[activePlayerIndex]}
                </strong>
              </Typography>

              <Box sx={{ mt: 3, display: "flex", gap: 2 }}>
                <AntButton
                  type="default"
                  icon={<HistoryIcon />}
                  onClick={() => setIsHistoryDrawerOpen(true)}
                  style={{
                    backgroundColor: "rgba(255,255,255,0.03)",
                    color: colors.textSecondary,
                    borderColor: colors.border,
                    borderRadius: 8,
                  }}
                >
                  ดูประวัติ ({discardPile.length} ใบ)
                </AntButton>
              </Box>
            </Paper>
          </Grid>
        </Grid>
      )}

      {/* GAME OVER STATE VIEW */}
      {gameState === "gameover" && (
        <Paper
          elevation={0}
          sx={{
            p: { xs: 4, md: 6 },
            backgroundColor: isDark
              ? "rgba(17, 24, 39, 0.8)"
              : "rgba(255,255,255,0.85)",
            border: "2px solid #ef4444",
            boxShadow: "0 0 30px rgba(239, 68, 68, 0.3)",
            borderRadius: 4,
            textAlign: "center",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <Box
            sx={{
              position: "absolute",
              top: -50,
              left: -50,
              width: 250,
              height: 250,
              borderRadius: "50%",
              background:
                "radial-gradient(circle, rgba(239,68,68,0.15) 0%, rgba(0,0,0,0) 70%)",
              filter: "blur(30px)",
            }}
          />

          <LocalBarIcon
            sx={{
              fontSize: "5rem",
              color: "#ef4444",
              mb: 2,
              filter: "drop-shadow(0 0 15px rgba(239,68,68,0.5))",
            }}
          />

          <Typography
            variant="h3"
            sx={{
              fontFamily: "Outfit, sans-serif",
              fontWeight: 900,
              color: "#ef4444",
              mb: 2,
              textShadow: "0 0 8px rgba(239,68,68,0.3)",
            }}
          >
            สิ้นสุดความท้าทาย! 🍻
          </Typography>

          {/* Round card summary grouped by drawer */}
          <Paper
            sx={{
              p: 2.5,
              mb: 4,
              textAlign: "left",
              backgroundColor: "rgba(255,255,255,0.04)",
              border: `1px solid ${colors.border}`,
            }}
          >
            <Typography
              variant="h6"
              sx={{ color: colors.text, fontWeight: 800, mb: 2 }}
            >
              สรุปไพ่ของแต่ละคน
            </Typography>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
              {players.map((playerName) => {
                const playerCards = getCardsForPlayer(playerName);
                return (
                  <Box
                    key={playerName}
                    sx={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 1.5,
                      flexWrap: "wrap",
                      p: 1.25,
                      borderRadius: "8px",
                      backgroundColor: "rgba(0,0,0,0.16)",
                    }}
                  >
                    <Typography
                      variant="body2"
                      sx={{
                        minWidth: 110,
                        color: colors.text,
                        fontWeight: 800,
                      }}
                    >
                      {playerName} ({playerCards.length})
                    </Typography>
                    {playerCards.length === 0 ? (
                      <Typography
                        variant="body2"
                        sx={{ color: colors.textSecondary }}
                      >
                        ยังไม่ได้จั่วไพ่
                      </Typography>
                    ) : (
                      <Box
                        sx={{ display: "flex", gap: 0.75, flexWrap: "wrap" }}
                      >
                        {playerCards.map((card) => (
                          <Box
                            key={card.id}
                            sx={{
                              px: 1,
                              py: 0.5,
                              borderRadius: "6px",
                              border: `1px solid ${SUIT_COLORS[card.suit]}80`,
                              color: SUIT_COLORS[card.suit],
                              fontSize: "0.8rem",
                              fontWeight: 800,
                            }}
                          >
                            {card.rank} {SUIT_SYMBOLS[card.suit]}
                          </Box>
                        ))}
                      </Box>
                    )}
                  </Box>
                );
              })}
            </Box>
          </Paper>

          {gameMode === "kings-cup" && kingsCount === 4 && fourthKingLoser && (
            <Box
              sx={{
                my: 4,
                p: 3,
                backgroundColor: "rgba(239, 68, 68, 0.08)",
                border: "1px solid rgba(239, 68, 68, 0.3)",
                borderRadius: "12px",
                display: "inline-block",
                maxWidth: 600,
              }}
            >
              <Typography
                variant="h5"
                sx={{
                  fontWeight: 800,
                  color: colors.text,
                  mb: 1,
                  fontFamily: "Outfit, sans-serif",
                }}
              >
                👑 ราชาครบ 4 ใบแล้ว!
              </Typography>
              <Typography
                variant="h4"
                sx={{
                  fontWeight: 900,
                  color: "#f59e0b",
                  my: 2,
                  fontFamily: "Outfit, sans-serif",
                }}
              >
                คุณ {fourthKingLoser} คือผู้ล้างแค้นดริ๊งก์แก้วกลาง! 🍺
              </Typography>
              <Typography variant="body2" sx={{ color: colors.textSecondary }}>
                จัดการยกล้อหรือกระดกหมดแก้วกลางโต๊ะ (King's Cup)
                เคลียร์ด่านเพื่อจบเกียรติยศสูงสุดรอบนี้!
              </Typography>
            </Box>
          )}

          <Typography
            variant="h6"
            sx={{ color: colors.text, mb: 4, fontFamily: "Inter, sans-serif" }}
          >
            {gameMode === "full-deck"
              ? "จั่วครบทั้งสำรับแล้ว! ปาร์ตี้รอบนี้จบลงอย่างสมบูรณ์"
              : `สถิติรอบนี้: จั่วไพ่ไปทั้งหมด ${discardPile.length} ใบ`}
          </Typography>

          <Grid container spacing={3} sx={{ mb: 4, justifyContent: "center" }}>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <Paper
                sx={{
                  p: 2,
                  // backgroundColor: "rgba(0,0,0,0.2)",
                  borderColor: colors.border,
                }}
              >
                <Typography
                  variant="subtitle2"
                  sx={{ color: colors.textSecondary, mb: 1 }}
                >
                  จำนวนกฎเหล็กที่ถูกตั้งขึ้น
                </Typography>
                <Typography
                  variant="h4"
                  sx={{ fontWeight: 800, color: "#84cc16" }}
                >
                  {activeJackRules.length} ข้อ
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <Paper
                sx={{
                  p: 2,
                  // backgroundColor: "rgba(0,0,0,0.2)",
                  borderColor: colors.border,
                }}
              >
                <Typography
                  variant="subtitle2"
                  sx={{ color: colors.textSecondary, mb: 1 }}
                >
                  คู่บัดดี้ที่สุมหัวผูกดวง
                </Typography>
                <Typography
                  variant="h4"
                  sx={{ fontWeight: 800, color: "#a855f7" }}
                >
                  {activeMates.length} คู่
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          <Space size="large">
            <AntButton
              type="primary"
              danger
              size="large"
              icon={<RefreshIcon />}
              onClick={handleRestart}
              style={{
                borderRadius: 8,
                height: 48,
                padding: "0 24px",
                fontWeight: 700,
                fontSize: "1rem",
              }}
            >
              เริ่มวงใหม่ (กลับไปจัดคน)
            </AntButton>

            <AntButton
              type="default"
              size="large"
              icon={<HistoryIcon />}
              onClick={() => setIsHistoryDrawerOpen(true)}
              style={{
                borderRadius: 8,
                height: 48,
                padding: "0 24px",
                fontWeight: 700,
                fontSize: "1rem",
                backgroundColor: "rgba(255,255,255,0.05)",
                color: colors.text,
                borderColor: colors.border,
              }}
            >
              ดูสรุปไพ่ทั้งหมด
            </AntButton>
          </Space>
        </Paper>
      )}

      {/* 3D CARD DISPLAY DIALOG MODAL */}
      <Dialog
        open={isCardModalOpen}
        onClose={handleDismissCardModal}
        maxWidth="xs"
        fullWidth
        slotProps={{
          paper: {
            style: {
              backgroundColor: "transparent",
              boxShadow: "none",
              overflow: "visible",
            },
          },
        }}
      >
        <DialogContent
          sx={{
            overflow: "visible",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            p: 0,
            position: "relative",
          }}
        >
          <IconButton
            aria-label="ปิดหน้าต่างไพ่"
            onClick={handleDismissCardModal}
            sx={{
              position: "absolute",
              top: -12,
              right: -12,
              zIndex: 20,
              color: "#ffffff",
              backgroundColor: "rgba(15, 23, 42, 0.78)",
              border: "1px solid rgba(255,255,255,0.2)",
              "&:hover": {
                backgroundColor: "rgba(239, 68, 68, 0.9)",
              },
            }}
          >
            <CloseIcon fontSize="small" />
          </IconButton>

          {/* 3D Rotating Card Container */}
          <Box
            sx={{
              perspective: "1000px",
              width: 280,
              height: 400,
              mb: 3,
            }}
          >
            <Box
              sx={{
                width: "100%",
                height: "100%",
                minHeight: 400,
                position: "relative",
                transformStyle: "preserve-3d",
                transition:
                  "transform 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
                transform: isCardFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
              }}
            >
              {/* CARD BACK SIDE */}
              <Box
                sx={{
                  position: "absolute",
                  width: "100%",
                  height: 400,
                  minHeight: 400,
                  boxSizing: "border-box",
                  backfaceVisibility: "hidden",
                  background:
                    "linear-gradient(135deg, #3b0764 0%, #1e1b4b 50%, #030712 100%)",
                  borderRadius: "20px",
                  border: "3px solid rgba(236,72,153,0.6)",
                  boxShadow: "0 20px 40px rgba(0,0,0,0.6)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  zIndex: 2,
                }}
              >
                <LocalBarIcon
                  sx={{
                    fontSize: "4.5rem",
                    color: "#ec4899",
                    mb: 2,
                    filter: "drop-shadow(0 0 10px #ec4899)",
                  }}
                />
                <Typography
                  variant="h5"
                  sx={{
                    fontFamily: "Outfit, sans-serif",
                    fontWeight: 900,
                    color: colors.text,
                    tracking: "1.5px",
                  }}
                >
                  DRUNK DECK
                </Typography>
              </Box>

              {/* CARD FRONT SIDE */}
              {currentCard && (
                <Box
                  onClick={() => isCardFlipped && handleCloseCardModal()}
                  sx={{
                    position: "absolute",
                    width: "100%",
                    height: 400,
                    minHeight: 400,
                    boxSizing: "border-box",
                    backfaceVisibility: "hidden",
                    backgroundColor: colors.paper,
                    borderRadius: "20px",
                    border: `3px solid ${SUIT_COLORS[currentCard.suit]}`,
                    boxShadow: `0 20px 40px rgba(0,0,0,0.6), 0 0 15px ${SUIT_COLORS[currentCard.suit]}40`,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    p: 3,
                    transform: "rotateY(180deg)",
                    color: colors.text,
                    zIndex: 1,
                    cursor: isCardFlipped ? "pointer" : "default",
                  }}
                >
                  {/* Top Index */}
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <Typography
                      variant="h4"
                      sx={{
                        fontWeight: 900,
                        fontFamily: "Outfit, sans-serif",
                        color: SUIT_COLORS[currentCard.suit],
                      }}
                    >
                      {currentCard.rank}
                    </Typography>
                    <Typography
                      variant="h4"
                      sx={{
                        color: SUIT_COLORS[currentCard.suit],
                        fontSize: "2rem",
                      }}
                    >
                      {SUIT_SYMBOLS[currentCard.suit]}
                    </Typography>
                  </Box>

                  {/* Central Graphic */}
                  <Box
                    sx={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      my: 2,
                    }}
                  >
                    {/* Big Suit Emblem */}
                    <Typography
                      sx={{
                        color: `${SUIT_COLORS[currentCard.suit]}15`,
                        fontSize: "8rem",
                        height: 120,
                        display: "flex",
                        alignItems: "center",
                        position: "absolute",
                        zIndex: 0,
                      }}
                    >
                      {SUIT_SYMBOLS[currentCard.suit]}
                    </Typography>

                    {/* Card Title Rule */}
                    <Typography
                      variant="h5"
                      align="center"
                      sx={{
                        fontWeight: 800,
                        fontFamily: "Outfit, sans-serif",
                        color: colors.text,
                        zIndex: 1,
                        lineHeight: 1.3,
                        mb: 1.5,
                        textShadow: "0 2px 4px rgba(0,0,0,0.8)",
                      }}
                    >
                      {currentCard.ruleTitle}
                    </Typography>

                    {/* Card Rule Description */}
                    <Typography
                      variant="body2"
                      align="center"
                      sx={{
                        color: colors.textSecondary,
                        zIndex: 1,
                        fontSize: "0.9rem",
                        lineHeight: 1.5,
                        px: 1,
                      }}
                    >
                      {currentCard.ruleDesc}
                    </Typography>
                  </Box>

                  {/* Bottom Index */}
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      transform: "rotate(180deg)",
                    }}
                  >
                    <Typography
                      variant="h4"
                      sx={{
                        fontWeight: 900,
                        fontFamily: "Outfit, sans-serif",
                        color: SUIT_COLORS[currentCard.suit],
                      }}
                    >
                      {currentCard.rank}
                    </Typography>
                    <Typography
                      variant="h4"
                      sx={{
                        color: SUIT_COLORS[currentCard.suit],
                        fontSize: "2rem",
                      }}
                    >
                      {SUIT_SYMBOLS[currentCard.suit]}
                    </Typography>
                  </Box>
                </Box>
              )}
            </Box>
          </Box>

          {/* Interactive forms based on card type */}
          {currentCard && isCardFlipped && (
            <Paper
              elevation={0}
              sx={{
                width: 320,
                p: 2.5,
                backgroundColor: "rgba(17,24,39,0.95)",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: "16px",
                textAlign: "center",
                boxShadow: "0 10px 25px rgba(0,0,0,0.5)",
              }}
            >
              <Typography
                variant="subtitle2"
                sx={{
                  color: "#ec4899",
                  fontWeight: 800,
                  mb: 2,
                  fontFamily: "Inter, sans-serif",
                }}
              >
                🎯 แอคชั่นผู้เล่น: คุณ {players[activePlayerIndex]}
              </Typography>

              {/* MATE CARD SELECTOR */}
              {currentCard.actionType === "mate" && (
                <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                  <InputLabel
                    id="mate-select-label"
                    sx={{ color: colors.textSecondary }}
                  >
                    เลือกคู่หูคู่ดริ๊งก์
                  </InputLabel>
                  <Select
                    labelId="mate-select-label"
                    value={selectedMate}
                    label="เลือกคู่หูคู่ดริ๊งก์"
                    onChange={(e) => setSelectedMate(e.target.value)}
                    sx={{
                      color: "#fff",
                      borderRadius: "8px",
                      "& .MuiOutlinedInput-notchedOutline": {
                        borderColor: colors.border,
                      },
                      "&:hover .MuiOutlinedInput-notchedOutline": {
                        borderColor: colors.primary,
                      },
                    }}
                  >
                    {players
                      .filter((_, idx) => idx !== activePlayerIndex)
                      .map((name) => (
                        <MenuItem key={name} value={name}>
                          {name}
                        </MenuItem>
                      ))}
                  </Select>
                </FormControl>
              )}

              {/* JACK CARD (J) RULE INPUT */}
              {currentCard.rank === "J" && (
                <TextField
                  fullWidth
                  size="small"
                  label="ตั้งกฎเหล็กใหม่ 1 ข้อ"
                  placeholder="เช่น ห้ามแตะหน้าผากตัวเอง..."
                  value={newCustomJackRule}
                  onChange={(e) => setNewCustomJackRule(e.target.value)}
                  sx={{
                    mb: 2,
                    "& .MuiInputLabel-root": { color: colors.textSecondary },
                    "& .MuiOutlinedInput-root": {
                      color: "#fff",
                      borderRadius: "8px",
                      "& fieldset": { borderColor: colors.border },
                      "&:hover fieldset": { borderColor: colors.primary },
                    },
                  }}
                />
              )}

              {/* 4TH KING FINISH PROMPT */}
              {gameMode === "kings-cup" &&
                currentCard.rank === "K" &&
                kingsCount === 4 && (
                  <Typography
                    variant="body2"
                    sx={{
                      color: "#ef4444",
                      fontWeight: 700,
                      mb: 2,
                      lineHeight: 1.4,
                    }}
                  >
                    💥 คุณจั่วได้ราชาใบสุดท้าย!
                    เตรียมตัวดื่มทั้งแก้วกลางให้หมดเพื่อเคลียร์ปาร์ตี้ครับ!
                  </Typography>
                )}

              {currentCard.rank === "6" && rulePreset === "drinking" ? (
                <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                  <MuiButton
                    variant="contained"
                    fullWidth
                    onClick={() => handleCloseCardModal(true)}
                    sx={{
                      py: 1.2,
                      fontWeight: 700,
                      borderRadius: "8px",
                      background:
                        "linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)",
                      "&:hover": {
                        background:
                          "linear-gradient(135deg, #db2777 0%, #7c3aed 100%)",
                      },
                    }}
                  >
                    เลือกมินิเกม 🎮
                  </MuiButton>
                  <MuiButton
                    variant="outlined"
                    fullWidth
                    onClick={() => handleCloseCardModal(false)}
                    sx={{
                      py: 1.2,
                      fontWeight: 700,
                      borderRadius: "8px",
                      color: "#fff",
                      borderColor: palette.border,
                      backgroundColor: isDark
                        ? "rgba(15, 23, 42, 0.78)"
                        : "rgba(79,70,229,0.08)",
                      "&:hover": {
                        borderColor: palette.primary,
                        backgroundColor: isDark
                          ? "rgba(15, 23, 42, 0.78)"
                          : "rgba(79,70,229,0.08)",
                      },
                    }}
                  >
                    รับทราบและจั่วไพ่ใบต่อไป ➔
                  </MuiButton>
                </Box>
              ) : (
                <MuiButton
                  variant="contained"
                  fullWidth
                  onClick={() => handleCloseCardModal()}
                  disabled={currentCard.actionType === "mate" && !selectedMate}
                  sx={{
                    py: 1.2,
                    fontWeight: 700,
                    borderRadius: "8px",
                    background:
                      "linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)",
                    "&:hover": {
                      background:
                        "linear-gradient(135deg, #db2777 30%, #7c3aed 100%)",
                    },
                    "&.Mui-disabled": {
                      backgroundColor: "rgba(255,255,255,0.05)",
                      color: "rgba(255,255,255,0.3)",
                    },
                  }}
                >
                  {gameMode === "kings-cup" && kingsCount === 4
                    ? "รับความตาย/จบเกม 💀"
                    : "รับทราบและส่งตาถัดไป ➔"}
                </MuiButton>
              )}
            </Paper>
          )}
        </DialogContent>
      </Dialog>

      {/* MINI GAME DIALOG */}
      <Dialog
        open={isMiniGameOpen}
        onClose={handleFinishMiniGame}
        maxWidth="sm"
        fullWidth
        slotProps={{
          paper: {
            style: {
              backgroundColor: colors.paper,
              border: `1px solid ${colors.border}`,
              borderRadius: 16,
            },
          },
        }}
      >
        <DialogTitle
          sx={{
            color: colors.text,
            fontFamily: "Outfit, sans-serif",
            fontWeight: 800,
          }}
        >
          🎮 มินิเกมการ์ด 6
        </DialogTitle>
        <DialogContent>
          {!selectedMiniGame ? (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
              <Typography sx={{ color: colors.textSecondary, mb: 1 }}>
                เลือกเกมที่จะเล่น คนแพ้หรือคนที่ถูกเลือกต้องดื่มตามกติกา
              </Typography>
              {miniGames.map((game) => (
                <MuiButton
                  key={game.id}
                  variant="outlined"
                  onClick={() => openMiniGame(game.id)}
                  sx={{
                    justifyContent: "flex-start",
                    p: 2,
                    textAlign: "left",
                    color: colors.text,
                    borderColor: colors.border,
                  }}
                >
                  {game.title}
                </MuiButton>
              ))}
              <MuiButton
                variant="outlined"
                onClick={() => openMiniGame("custom")}
                sx={{
                  justifyContent: "flex-start",
                  p: 2,
                  textAlign: "left",
                  color: colors.primary,
                  borderColor: colors.primary,
                  fontWeight: 800,
                }}
              >
                ✨ สร้างมินิเกมเอง
              </MuiButton>
            </Box>
          ) : (
            <Box>
              <MuiButton
                size="small"
                onClick={() => setSelectedMiniGame(null)}
                sx={{ color: colors.textSecondary, mb: 1 }}
              >
                ← กลับไปเลือกเกม
              </MuiButton>
              <Typography
                variant="h5"
                sx={{ color: "#fbbf24", fontWeight: 800, mb: 1.5 }}
              >
                {selectedCatalogMiniGame?.title}
                {selectedMiniGame === "counting-number" && "🔢 นับเลขล่าตัวเลข"}
                {selectedMiniGame === "custom" &&
                  (customMiniGameName.trim() || "✨ มินิเกมที่คิดเอง")}
              </Typography>
              {selectedMiniGame === "math-blitz" ? (
                !mathGameStarted ? (
                  <Box
                    sx={{ display: "flex", flexDirection: "column", gap: 2 }}
                  >
                    <Typography sx={{ color: colors.text, lineHeight: 1.7 }}>
                      ตอบโจทย์เลขให้ไวที่สุดภายใน 5 วินาที
                      ตอบผิดหรือหมดเวลาจะจบเกมทันที
                    </Typography>
                    <MuiButton
                      fullWidth
                      variant="contained"
                      onClick={startMathGame}
                      sx={{
                        py: 1.2,
                        fontWeight: 800,
                        background: "linear-gradient(135deg, #ec4899, #8b5cf6)",
                      }}
                    >
                      เริ่ม Math Blitz
                    </MuiButton>
                  </Box>
                ) : mathGameOver ? (
                  <Box sx={{ textAlign: "center" }}>
                    <Typography
                      sx={{
                        color: "#fbbf24",
                        fontSize: "2rem",
                        fontWeight: 900,
                      }}
                    >
                      {mathScore} คะแนน
                    </Typography>
                    <Typography
                      sx={{ color: "#ef4444", fontWeight: 800, mt: 1 }}
                    >
                      {mathPenalty}
                    </Typography>
                    <MuiButton
                      fullWidth
                      variant="contained"
                      onClick={handleFinishMiniGame}
                      sx={{
                        mt: 2,
                        py: 1.2,
                        fontWeight: 800,
                        background: "linear-gradient(135deg, #ec4899, #8b5cf6)",
                      }}
                    >
                      จบเกม กลับไปเล่นไพ่ต่อ
                    </MuiButton>
                  </Box>
                ) : (
                  <Box
                    sx={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 2,
                      textAlign: "center",
                    }}
                  >
                    <Typography sx={{ color: "#fbbf24", fontWeight: 800 }}>
                      เวลา {mathTimeLeft.toFixed(1)} วินาที · คะแนน {mathScore}
                    </Typography>
                    <Typography
                      sx={{
                        color: colors.text,
                        fontSize: "2rem",
                        fontWeight: 900,
                      }}
                    >
                      {mathQuestion.left} {mathQuestion.operator}{" "}
                      {mathQuestion.right} = ?
                    </Typography>
                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns: "repeat(2, 1fr)",
                        gap: 1,
                      }}
                    >
                      {mathQuestion.options.map((option) => (
                        <MuiButton
                          key={option}
                          variant="outlined"
                          onClick={() => answerMathQuestion(option)}
                          sx={{
                            color: colors.text,
                            borderColor: colors.border,
                            py: 1.2,
                          }}
                        >
                          {option}
                        </MuiButton>
                      ))}
                    </Box>
                  </Box>
                )
              ) : selectedMiniGame === "counting-number" ? (
                !countingStarted ? (
                  <Box
                    sx={{ display: "flex", flexDirection: "column", gap: 2 }}
                  >
                    <Typography sx={{ color: colors.text, lineHeight: 1.7 }}>
                      ตั้งเลขเป้าหมายลับ แล้วผลัดกันนับได้ครั้งละ 1 ถึง 3 ตัว
                      ใครนับโดนเลขเป้าหมายต้องดื่ม
                    </Typography>
                    <TextField
                      type="number"
                      label="เลขเป้าหมาย"
                      value={countingTarget}
                      onChange={(event) =>
                        setCountingTarget(
                          Math.max(3, Number(event.target.value) || 3),
                        )
                      }
                      slotProps={{ htmlInput: { min: 0, max: 99 } }}
                      sx={{
                        "& .MuiInputBase-input": { color: colors.text },
                        "& .MuiInputLabel-root": {
                          color: colors.textSecondary,
                        },
                      }}
                    />
                    <MuiButton
                      fullWidth
                      variant="contained"
                      onClick={startCountingGame}
                      sx={{
                        py: 1.2,
                        fontWeight: 800,
                        background: "linear-gradient(135deg, #ec4899, #8b5cf6)",
                      }}
                    >
                      เริ่มเกมนับเลข
                    </MuiButton>
                  </Box>
                ) : (
                  <Box
                    sx={{ display: "flex", flexDirection: "column", gap: 2 }}
                  >
                    <Typography sx={{ color: colors.textSecondary }}>
                      ตาของคุณ {players[activePlayerIndex]} · เลขล่าสุด{" "}
                      {countingNumber}
                    </Typography>
                    <Box sx={{ display: "flex", gap: 1 }}>
                      {[1, 2, 3].map((amount) => (
                        <MuiButton
                          key={amount}
                          fullWidth
                          variant="outlined"
                          disabled={Boolean(countingLoser)}
                          onClick={() => countNumbers(amount)}
                          sx={{
                            color: colors.text,
                            borderColor: colors.border,
                          }}
                        >
                          +{amount} ตัว
                        </MuiButton>
                      ))}
                    </Box>
                    {countingTargetVisible ? (
                      <Typography sx={{ color: "#fbbf24", fontWeight: 800 }}>
                        เลขเป้าหมายคือ {countingTarget}
                      </Typography>
                    ) : (
                      <MuiButton
                        variant="text"
                        onClick={() => setCountingTargetVisible(true)}
                        sx={{ color: colors.textSecondary }}
                      >
                        เปิดดูเลขที่กำหนด
                      </MuiButton>
                    )}
                    {countingLoser && (
                      <Typography
                        sx={{
                          color: "#ef4444",
                          fontWeight: 900,
                          fontSize: "1.1rem",
                        }}
                      >
                        คุณ {countingLoser} นับโดนเลข {countingTarget} แล้ว
                        ดื่มเลย! 🍺
                      </Typography>
                    )}
                    {countingLoser && (
                      <MuiButton
                        fullWidth
                        variant="contained"
                        onClick={handleFinishMiniGame}
                        sx={{
                          py: 1.2,
                          fontWeight: 800,
                          background:
                            "linear-gradient(135deg, #ec4899, #8b5cf6)",
                        }}
                      >
                        จบเกม กลับไปเล่นไพ่ต่อ
                      </MuiButton>
                    )}
                  </Box>
                )
              ) : (
                <>
                  {selectedMiniGame === "custom" && (
                    <Box
                      sx={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 1.5,
                        mb: 2,
                      }}
                    >
                      <TextField
                        fullWidth
                        size="small"
                        label="ชื่อมินิเกม"
                        value={customMiniGameName}
                        onChange={(event) =>
                          setCustomMiniGameName(event.target.value)
                        }
                        sx={{
                          "& .MuiInputBase-input": { color: colors.text },
                          "& .MuiInputLabel-root": {
                            color: colors.textSecondary,
                          },
                        }}
                      />
                      <TextField
                        fullWidth
                        multiline
                        minRows={3}
                        size="small"
                        label="กติกามินิเกม"
                        value={customMiniGameRules}
                        onChange={(event) =>
                          setCustomMiniGameRules(event.target.value)
                        }
                        sx={{
                          "& .MuiInputBase-input": { color: colors.text },
                          "& .MuiInputLabel-root": {
                            color: colors.textSecondary,
                          },
                        }}
                      />
                    </Box>
                  )}
                  <Typography
                    sx={{ color: colors.text, lineHeight: 1.7, mb: 2 }}
                  >
                    {selectedCatalogMiniGame?.rules}
                    {selectedMiniGame === "custom" &&
                      customMiniGameRules.trim()}
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{ color: colors.textSecondary }}
                  >
                    ผู้เล่นที่จั่วการ์ด 6: คุณ {players[activePlayerIndex]}
                  </Typography>
                  <MuiButton
                    fullWidth
                    variant="contained"
                    onClick={handleFinishMiniGame}
                    sx={{
                      mt: 3,
                      py: 1.2,
                      fontWeight: 800,
                      background: "linear-gradient(135deg, #ec4899, #8b5cf6)",
                    }}
                  >
                    จบมินิเกม และกลับไปจั่วไพ่
                  </MuiButton>
                </>
              )}
            </Box>
          )}
        </DialogContent>
      </Dialog>

      {/* DRAWN HISTORY DRAWER */}
      <Drawer
        anchor="right"
        open={isHistoryDrawerOpen}
        onClose={() => setIsHistoryDrawerOpen(false)}
        slotProps={{
          paper: {
            style: {
              width: 320,
              backgroundColor: colors.paper,
              borderLeft: `1px solid ${colors.border}`,
              padding: 20,
            },
          },
        }}
      >
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            mb: 3,
          }}
        >
          <Typography
            variant="h6"
            sx={{
              fontFamily: "Outfit, sans-serif",
              fontWeight: 800,
              color: colors.text,
              display: "flex",
              alignItems: "center",
              gap: 1,
            }}
          >
            <HistoryIcon sx={{ color: colors.primary }} />
            ประวัติการจั่วไพ่ ({discardPile.length} ใบ)
          </Typography>
          <IconButton
            onClick={() => setIsHistoryDrawerOpen(false)}
            size="small"
            sx={{ color: colors.textSecondary }}
          >
            <CloseIcon />
          </IconButton>
        </Box>

        {discardPile.length === 0 ? (
          <Typography
            variant="body2"
            sx={{ color: colors.textSecondary, textAlign: "center", py: 4 }}
          >
            ยังไม่มีประวัติการจั่วไพ่ในรอบนี้
          </Typography>
        ) : (
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              gap: 2,
              overflowY: "auto",
              height: "calc(100vh - 100px)",
              pr: 1,
              "&::-webkit-scrollbar": { width: "4px" },
            }}
          >
            {discardPile.map((card, idx) => (
              <Box
                key={card.id}
                sx={{
                  p: 2,
                  borderRadius: "10px",
                  backgroundColor: "rgba(255,255,255,0.02)",
                  border: `1px solid ${SUIT_COLORS[card.suit]}30`,
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 1.5,
                }}
              >
                <Box
                  sx={{
                    width: 36,
                    height: 48,
                    borderRadius: "6px",
                    border: `1px solid ${SUIT_COLORS[card.suit]}`,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: "rgba(0,0,0,0.3)",
                    flexShrink: 0,
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{
                      fontWeight: 800,
                      fontSize: "0.75rem",
                      color: SUIT_COLORS[card.suit],
                    }}
                  >
                    {card.rank}
                  </Typography>
                  <Typography
                    sx={{
                      color: SUIT_COLORS[card.suit],
                      fontSize: "0.9rem",
                      lineHeight: 1,
                    }}
                  >
                    {SUIT_SYMBOLS[card.suit]}
                  </Typography>
                </Box>
                <Box>
                  <Typography
                    variant="subtitle2"
                    sx={{
                      color: colors.text,
                      fontWeight: 700,
                      fontSize: "0.85rem",
                    }}
                  >
                    {card.ruleTitle}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      color: colors.primary,
                      display: "block",
                      fontWeight: 700,
                    }}
                  >
                    ผู้จั่ว: {card.drawnBy ?? "ไม่ทราบชื่อ"}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      color: colors.textSecondary,
                      display: "block",
                      mt: 0.5,
                      fontSize: "0.75rem",
                    }}
                  >
                    {card.ruleDesc}
                  </Typography>
                </Box>
              </Box>
            ))}
          </Box>
        )}
      </Drawer>

      {/* RULES CUSTOMIZER MODAL */}
      <Dialog
        open={isRulesCustomizerOpen}
        onClose={() => setIsRulesCustomizerOpen(false)}
        maxWidth="sm"
        fullWidth
        slotProps={{
          paper: {
            style: {
              backgroundColor: colors.paper,
              border: `1px solid ${colors.border}`,
              borderRadius: 16,
            },
          },
        }}
      >
        <DialogTitle
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: `1px solid ${colors.border}`,
            pb: 2,
          }}
        >
          <Typography
            variant="h6"
            sx={{
              fontFamily: "Outfit, sans-serif",
              fontWeight: 800,
              color: colors.text,
              display: "flex",
              alignItems: "center",
              gap: 1,
            }}
          >
            <GavelIcon sx={{ color: colors.primary }} />
            ปรับแต่งกฎของสำรับการ์ด
          </Typography>
          <IconButton
            onClick={() => setIsRulesCustomizerOpen(false)}
            size="small"
            sx={{ color: colors.textSecondary }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ py: 3, maxHeight: 500, overflowY: "auto" }}>
          <Typography
            variant="body2"
            sx={{ color: colors.textSecondary, mb: 3 }}
          >
            ตั้งค่ากติกาส่วนตัวที่เหมาะสมกับวงเหล้าและเพื่อนๆ ของคุณ ปรับหัวข้อ
            (Title) หรือรายละเอียดความฮา (Description) ด้านล่างได้เลยครับ
          </Typography>

          <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
            {(Object.keys(customRules) as Rank[]).map((rank) => {
              const rule = customRules[rank];
              return (
                <Box
                  key={rank}
                  sx={{
                    p: 2,
                    borderRadius: "10px",
                    backgroundColor: "rgba(255,255,255,0.02)",
                    border: `1px solid ${colors.border}`,
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      gap: 2,
                      mb: 2,
                      alignItems: "center",
                    }}
                  >
                    <Box
                      sx={{
                        width: 32,
                        height: 32,
                        borderRadius: "50%",
                        backgroundColor: colors.primary,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 900,
                        color: "#fff",
                        fontFamily: "Outfit, sans-serif",
                        fontSize: "0.9rem",
                        flexShrink: 0,
                      }}
                    >
                      {rank}
                    </Box>
                    <TextField
                      fullWidth
                      size="small"
                      label="หัวข้อกฎ"
                      value={rule.title}
                      onChange={(e) => {
                        setCustomRules({
                          ...customRules,
                          [rank]: { ...rule, title: e.target.value },
                        });
                      }}
                      sx={{
                        "& .MuiInputLabel-root": {
                          color: colors.textSecondary,
                        },
                        "& .MuiOutlinedInput-root": { color: colors.text },
                      }}
                    />
                  </Box>
                  <TextField
                    fullWidth
                    size="small"
                    multiline
                    rows={2}
                    label="คำอธิบายกติกา"
                    value={rule.desc}
                    onChange={(e) => {
                      setCustomRules({
                        ...customRules,
                        [rank]: { ...rule, desc: e.target.value },
                      });
                    }}
                    sx={{
                      "& .MuiInputLabel-root": { color: colors.textSecondary },
                      "& .MuiOutlinedInput-root": { color: "#fff" },
                    }}
                  />
                </Box>
              );
            })}
          </Box>
        </DialogContent>
        <Box
          sx={{
            p: 2.5,
            borderTop: `1px solid ${colors.border}`,
            display: "flex",
            justifyContent: "flex-end",
            gap: 1.5,
          }}
        >
          <AntButton
            type="default"
            onClick={() => {
              setRulePreset("standard");
              setCustomRules(createCustomRules("standard"));
            }}
            style={{
              borderRadius: 8,
              backgroundColor: "rgba(255,255,255,0.03)",
              color: colors.textSecondary,
              borderColor: colors.border,
            }}
          >
            รีเซ็ตเป็นค่าเริ่มต้น
          </AntButton>
          <AntButton
            type="primary"
            onClick={() => setIsRulesCustomizerOpen(false)}
            style={{ borderRadius: 8 }}
          >
            บันทึกกฎสำรับ
          </AntButton>
        </Box>
      </Dialog>
    </Box>
  );
}
