"use client";
import Link from "next/link";
import React, { useState, useEffect, useSyncExternalStore } from "react";
import {
  Box,
  Typography,
  TextField,
  Button as MuiButton,
  IconButton,
  Dialog,
  DialogContent,
  DialogTitle,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Drawer,
} from "@mui/material";
import { Button as AntButton } from "antd";
import setup from "./setup.module.css";
import PublicIcon from "@mui/icons-material/Public";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import RefreshIcon from "@mui/icons-material/Refresh";
import HistoryIcon from "@mui/icons-material/History";
import CloseIcon from "@mui/icons-material/Close";
import LocalBarIcon from "@mui/icons-material/LocalBar";
import GroupAddIcon from "@mui/icons-material/GroupAdd";
import GavelIcon from "@mui/icons-material/Gavel";

import { colors } from "@/theme/theme";
import { miniGames, type MiniGameId } from "@/modules/mini-games";
import {
  CARD_EFFECTS, SUIT_COLORS, SUIT_SYMBOLS, createCustomRules, createDeck,
  restoreCardCopy, updateRuleCopy,
  type BuddyMode, type Card, type CardEffect, type CustomRule, type GameMode, type Rank, type RulePreset,
} from "@/lib/drunk-deck";
import styles from "./drinking-game.module.css";

type MiniGame = MiniGameId | "custom";
type MathQuestion = {
  left: number;
  right: number;
  operator: "+" | "-" | "×";
  answer: number;
  options: number[];
};
const ROUND_STORAGE_KEY = "drunk-deck:round:v1";

function readSavedRound() {
  try {
    return window.localStorage.getItem(ROUND_STORAGE_KEY);
  } catch {
    return null;
  }
}

function clearSavedRound() {
  try {
    window.localStorage.removeItem(ROUND_STORAGE_KEY);
  } catch {
    // Storage may be disabled.
  }
}

function subscribeToSavedRound(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

function emptySavedRound() {
  return null;
}

const randomMathInt = (max: number) => {
  const bytes = new Uint32Array(1);
  window.crypto.getRandomValues(bytes);
  return bytes[0] % max;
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
    const j = randomMathInt(i + 1);
    [options[i], options[j]] = [options[j], options[i]];
  }

  return { left, right, operator, answer, options };
};

export default function DrinkingGameModule() {
  // Game states
  const [gameState, setGameState] = useState<"setup" | "playing" | "gameover">(
    "setup",
  );
  const [players, setPlayers] = useState(["ผู้เล่น 1", "ผู้เล่น 2"]);
  const [playerError, setPlayerError] = useState("");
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
  const [countingPlayerIndex, setCountingPlayerIndex] = useState(0);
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

  const savedRound = useSyncExternalStore(
    subscribeToSavedRound,
    readSavedRound,
    emptySavedRound,
  );
  const round = {
    gameState,
    players,
    activePlayerIndex,
    gameMode,
    rulePreset,
    buddyMode,
    deck,
    discardPile,
    currentCard,
    kingsCount,
    angelCards,
    customRules,
    activeMates,
    activeJackRules,
    questionMaster,
    isMiniGameOpen,
    selectedMiniGame,
    miniGameEndsRound,
    customMiniGameName,
    customMiniGameRules,
    countingPlayerIndex,
    countingTarget,
    countingNumber,
    countingStarted,
    countingTargetVisible,
    countingLoser,
    mathQuestion,
    mathTimeLeft,
    mathScore,
    mathGameStarted,
    mathGameOver,
    mathPenalty,
    selectedMate,
    newCustomJackRule,
    fourthKingLoser,
  };
  const serializedRound = gameState === "setup" ? null : JSON.stringify(round);

  useEffect(() => {
    if (!serializedRound) return;
    try {
      window.localStorage.setItem(ROUND_STORAGE_KEY, serializedRound);
    } catch {
      // The current round can still be played when storage is unavailable.
    }
  }, [serializedRound]);

  const resumeRound = () => {
    if (!savedRound) return;

    let saved: typeof round;
    try {
      saved = JSON.parse(savedRound);
    } catch {
      clearSavedRound();
      setPlayerError("เปิดรอบที่บันทึกไว้ไม่ได้ กรุณาเริ่มรอบใหม่");
      return;
    }

    if (
      !saved ||
      (saved.gameState !== "playing" && saved.gameState !== "gameover") ||
      !Array.isArray(saved.players) ||
      saved.players.length < 2 ||
      !saved.players[saved.activePlayerIndex] ||
      !Array.isArray(saved.deck) ||
      !Array.isArray(saved.discardPile) ||
      !saved.customRules
    ) {
      clearSavedRound();
      setPlayerError("เปิดรอบที่บันทึกไว้ไม่ได้ กรุณาเริ่มรอบใหม่");
      return;
    }

    setGameState(saved.gameState);
    setPlayers(saved.players);
    setActivePlayerIndex(saved.activePlayerIndex);
    setGameMode(saved.gameMode);
    setRulePreset(saved.rulePreset);
    setBuddyMode(saved.buddyMode);
    const restoreCard = (card: Card) => restoreCardCopy(card, saved.rulePreset);
    setDeck(saved.deck.map(restoreCard));
    setDiscardPile(saved.discardPile.map(restoreCard));
    setCurrentCard(saved.currentCard ? restoreCard(saved.currentCard) : null);
    setKingsCount(saved.kingsCount);
    setAngelCards(saved.angelCards);
    const restoredRules = { ...saved.customRules };
    (Object.keys(restoredRules) as Rank[]).forEach((rank) => {
      const rule = restoredRules[rank];
      restoredRules[rank] = updateRuleCopy(rule, rule.effect, saved.rulePreset);
    });
    setCustomRules(restoredRules);
    setActiveMates(saved.activeMates);
    setActiveJackRules(saved.activeJackRules);
    setQuestionMaster(saved.questionMaster);
    setIsMiniGameOpen(saved.isMiniGameOpen);
    setSelectedMiniGame(saved.selectedMiniGame);
    setMiniGameEndsRound(saved.miniGameEndsRound);
    setCustomMiniGameName(saved.customMiniGameName);
    setCustomMiniGameRules(saved.customMiniGameRules);
    setCountingPlayerIndex(saved.countingPlayerIndex);
    setCountingTarget(saved.countingTarget);
    setCountingNumber(saved.countingNumber);
    setCountingStarted(saved.countingStarted);
    setCountingTargetVisible(saved.countingTargetVisible);
    setCountingLoser(saved.countingLoser);
    setMathQuestion(saved.mathQuestion);
    setMathTimeLeft(saved.mathTimeLeft);
    setMathScore(saved.mathScore);
    setMathGameStarted(saved.mathGameStarted);
    setMathGameOver(saved.mathGameOver);
    setMathPenalty(saved.mathPenalty);
    setSelectedMate(saved.selectedMate);
    setNewCustomJackRule(saved.newCustomJackRule);
    setFourthKingLoser(saved.fourthKingLoser);
    setIsCardModalOpen(Boolean(saved.currentCard));
    setIsCardFlipped(Boolean(saved.currentCard));
    setPlayerError("");
  };

  const resizePlayers = (count: number) => {
    const names = players.slice(0, count);
    let number = names.length + 1;
    while (names.length < count) {
      const name = `ผู้เล่น ${number++}`;
      if (!names.some((existing) => existing.trim() === name)) names.push(name);
    }
    setPlayers(names);
    setPlayerError("");
  };

  const initializeGame = () => {
    const names = players.map((name) => name.trim());
    if (names.some((name) => !name) || new Set(names).size !== names.length) {
      setPlayerError("กรอกชื่อผู้เล่นให้ครบและใช้ชื่อไม่ซ้ำกัน");
      return;
    }

    setPlayers(names);
    setPlayerError("");
    setDeck(createDeck(customRules));
    setDiscardPile([]);
    setCurrentCard(null);
    setKingsCount(0);
    setFourthKingLoser("");
    setAngelCards({});
    setActivePlayerIndex(0);
    setActiveMates([]);
    setActiveJackRules([]);
    setQuestionMaster(null);
    setGameState("playing");
  };

  useEffect(() => {
    if (!isCardModalOpen || !currentCard || isCardFlipped) return;
    const timer = window.setTimeout(() => setIsCardFlipped(true), 300);
    return () => window.clearTimeout(timer);
  }, [currentCard, isCardFlipped, isCardModalOpen]);

  const handleDrawCard = () => {
    if (isMiniGameOpen) return;
    if (currentCard) {
      setIsCardModalOpen(true);
      return;
    }

    const card = deck[deck.length - 1];
    if (!card) return;

    const playerName = players[activePlayerIndex];
    setCurrentCard(card);
    setDeck(deck.slice(0, -1));
    setIsCardModalOpen(true);
    setIsCardFlipped(false);
    setSelectedMate("");
    setNewCustomJackRule("");

    if (card.rank === "K") {
      setKingsCount(kingsCount + 1);
      if (gameMode === "kings-cup" && kingsCount === 3) {
        setFourthKingLoser(playerName);
      }
    }

    if (card.effect === "angel") {
      setAngelCards((currentCards) => ({
        ...currentCards,
        [playerName]: (currentCards[playerName] ?? 0) + 1,
      }));
    }

    if (card.effect === "question") setQuestionMaster(playerName);
  };

  const handleDismissCardModal = () => {
    setIsCardModalOpen(false);
  };

  // Dismiss drawn card modal and finalize actions
  const endsRound = gameMode === "kings-cup" ? kingsCount === 4 : deck.length === 0;
  const canAdvanceCard = isCardFlipped && (currentCard?.effect !== "mate" || !!selectedMate);
  const cardActionLabel = currentCard?.effect === "mini-game"
    ? "แตะไพ่เพื่อเลือกมินิเกม"
    : endsRound ? "แตะไพ่เพื่อจบรอบ" : "แตะไพ่เพื่อส่งตาถัดไป";
  const showTurnHandoff =
    gameState === "playing" &&
    discardPile.length > 0 &&
    deck.length > 0 &&
    !currentCard &&
    !isMiniGameOpen;
  const finishMiniGameLabel = miniGameEndsRound
    ? "จบมินิเกมและจบรอบ"
    : "จบมินิเกมและส่งตาถัดไป";

  const handleCloseCardModal = (openMiniGame = true) => {
    if (!currentCard || !isCardFlipped) return;
    if (currentCard.effect === "mate" && !selectedMate) return;

    const startsMiniGame =
      currentCard.effect === "mini-game";

    // Apply special actions
    if (currentCard.effect === "mate" && selectedMate) {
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

    if (currentCard.effect === "rule" && newCustomJackRule.trim()) {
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

    setIsCardModalOpen(false);

    if (startsMiniGame && openMiniGame) {
      setMiniGameEndsRound(endsRound);
      setIsMiniGameOpen(true);
      return;
    }

    if (endsRound) {
      setGameState("gameover");
      return;
    }

    setActivePlayerIndex((activePlayerIndex + 1) % players.length);
  };

  const handleFinishMiniGame = () => {
    setIsMiniGameOpen(false);
    setSelectedMiniGame(null);
    if (miniGameEndsRound) {
      setMiniGameEndsRound(false);
      setGameState("gameover");
      return;
    }

    setActivePlayerIndex((activePlayerIndex + 1) % players.length);
  };

  const startCountingGame = () => {
    setCountingPlayerIndex(activePlayerIndex);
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
      setCountingLoser(players[countingPlayerIndex]);
      return;
    }
    setCountingNumber(nextNumber);
    setCountingPlayerIndex((countingPlayerIndex + 1) % players.length);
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

  useEffect(() => {
    if (!isMiniGameOpen || selectedMiniGame !== "math-blitz" || !mathGameStarted || mathGameOver)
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
  }, [isMiniGameOpen, mathGameOver, mathGameStarted, selectedMiniGame]);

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
    clearSavedRound();
    setIsCardModalOpen(false);
    setIsMiniGameOpen(false);
    setMiniGameEndsRound(false);
    setSelectedMiniGame(null);
    setIsHistoryDrawerOpen(false);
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

  const isSetup = gameState === "setup";
  return (
    <Box className={setup.page}>
      {isSetup && (
        <main className={setup.lobby}>
          <header className={setup.hero}>
            <div>
              <Link href="/" className={setup.back}>‹ กลับหน้าหลัก</Link>
              <h1>DRUNK <em>DECK</em></h1>
              <p>เกมไพ่ปาร์ตี้สำหรับ 2–12 คน</p>
            </div>
            <div className={setup.fan} aria-hidden="true">
              <b>J<span>♣</span></b><b>K<span>♥</span></b><b>A<span>♠</span></b>
            </div>
          </header>
          <Link className={setup.online} href="/drinking-game/online">
            <PublicIcon />
            <div><strong>เล่นออนไลน์</strong><small>สร้างห้องหรือเข้าห้อง เล่นบนมือถือคนละเครื่อง</small></div>
            <ArrowForwardIcon />
          </Link>
          <section className={setup.sheet}>
            <header><h2>เล่นเครื่องเดียว</h2><span aria-hidden="true">♠ <i>♥ ♦</i> ♣</span></header>
            {savedRound && <button className={setup.resume} onClick={resumeRound}>เล่นรอบที่บันทึกไว้ต่อ →</button>}
            <div className={setup.columns}>
              <div>
                <fieldset className={setup.modes}>
                  <legend>รูปแบบเกม</legend>
                  <button aria-pressed={gameMode === "full-deck"} onClick={() => setGameMode("full-deck")}>
                    <b>♠</b>หมดสำรับ<small>จั่วครบ 52 ใบ</small>
                  </button>
                  <button aria-pressed={gameMode === "kings-cup"} onClick={() => setGameMode("kings-cup")}>
                    <b>♛</b>King’s Cup<small>จบที่ K ใบที่ 4</small>
                  </button>
                </fieldset>
                <div className={setup.rules}>
                  <label>ชุดกฎพื้นฐาน
                    <select value={rulePreset} onChange={event => {
                      const preset = event.target.value as RulePreset;
                      setRulePreset(preset);
                      setCustomRules(createCustomRules(preset));
                    }}>
                      <option value="standard">มาตรฐาน</option>
                      <option value="drinking">เน้นดื่ม</option>
                    </select>
                  </label>
                  <label>รูปแบบบัดดี้
                    <select value={buddyMode} onChange={event => setBuddyMode(event.target.value as BuddyMode)}>
                      <option value="replace">เลือกใหม่ทุกครั้ง</option>
                      <option value="stack">สะสมหลายคู่</option>
                    </select>
                  </label>
                </div>
                <button className={setup.custom} onClick={() => setIsRulesCustomizerOpen(true)}>
                  <GavelIcon fontSize="small" /> ปรับกติกาแต่ละใบ
                </button>
              </div>
              <div>
                <div className={setup.group}>
                  <GroupAddIcon /> ผู้เล่น
                  <select aria-label="จำนวนผู้เล่น" value={players.length} onChange={event => resizePlayers(Number(event.target.value))}>
                    {Array.from({ length: Math.max(11, players.length - 1) }, (_, i) =>
                      <option key={i} value={i + 2}>{i + 2} คน</option>)}
                  </select>
                </div>
                <div className={setup.names}>
                  {players.map((name, index) => (
                    <label key={index}>
                      <span>{index + 1}</span>
                      <input aria-label={`ชื่อผู้เล่นคนที่ ${index + 1}`} value={name}
                        onFocus={event => event.target.select()}
                        onChange={event => {
                          setPlayers(players.map((player, position) => position === index ? event.target.value : player));
                          setPlayerError("");
                        }} />
                    </label>
                  ))}
                </div>
                {playerError && <p role="alert">{playerError}</p>}
              </div>
            </div>
            <button className={setup.start} onClick={initializeGame} disabled={players.length < 2}>
              <PlayArrowIcon />{savedRound ? "เริ่มรอบใหม่แทนรอบที่บันทึกไว้" : "เริ่มเกมและสับไพ่"}
            </button>
          </section>
        </main>
      )}

      {!isSetup && (
        <main className={styles.board}>
          <header className={styles.bar}>
            <strong>♠ DRUNK DECK</strong>
            <button onClick={() => setIsHistoryDrawerOpen(true)}><HistoryIcon /> ประวัติ ({discardPile.length})</button>
            {gameState === "playing" && <button onClick={handleRestart}><RefreshIcon /> เริ่มใหม่</button>}
          </header>
          {gameState === "playing" ? (
            <>
              <div className={styles.score}>
                <span>{gameMode === "kings-cup" ? "King’s Cup" : "หมดสำรับ"}</span>
                <span>เหลือ <b>{deck.length}</b> ใบ</span>
                <span>♛ K <b>{kingsCount}/4</b></span>
              </div>
              <section className={styles.felt}>
                <span>ถึงตาของ</span>
                <h1>{players[activePlayerIndex]}</h1>
                {getActiveMatesText() && <small>{getActiveMatesText()}</small>}
                <button className={styles.deckCard} disabled={isMiniGameOpen} onClick={handleDrawCard}>
                  <LocalBarIcon className={styles.cardBackIcon} />
                  <strong>DRUNK DECK</strong>
                  <span>{currentCard ? "ดูไพ่ที่ค้างอยู่" : "แตะเพื่อจั่วไพ่"}</span>
                </button>
                <div className={styles.queue} aria-label="ลำดับผู้เล่น">
                  {players.map((name, i) => (
                    <span key={name} aria-current={i === activePlayerIndex}>
                      <b>{i + 1}</b>{name}
                    </span>
                  ))}
                </div>
              </section>
              <section className={styles.status}>
                {Object.entries(angelCards).map(([name, count]) => (
                  <div key={name}>
                    <b>{name} · นางฟ้า × {count}</b>
                    <button onClick={() => handleUseAngelCard(name)}>ใช้การ์ดนางฟ้า</button>
                    <small>ข้ามการดื่ม 1 ครั้ง หรือพักเข้าห้องน้ำ</small>
                  </div>
                ))}
                {questionMaster && <p>Question Master · {questionMaster}</p>}
                {activeMates.map((pair, i) => <p key={i}>บัดดี้ · {pair.p1} ↔ {pair.p2}</p>)}
                {activeJackRules.map((rule, i) => <p key={i}>กฎข้อ {i + 1} · {rule}</p>)}
                {players.map(name => {
                  const cards = getKingsForPlayer(name);
                  return cards.length > 0 && <p key={name}>♛ {name} · {cards.map(card => "K" + SUIT_SYMBOLS[card.suit]).join(" ")}</p>;
                })}
              </section>
            </>
          ) : (
            <section className={styles.summary}>
              <span aria-hidden="true">♛</span>
              <h1>สรุปผลรอบนี้</h1>
              <p>{gameMode === "kings-cup" ? "King’s Cup · ครบ 4 ราชา" : "จั่วครบทั้งสำรับแล้ว"}</p>
              {gameMode === "kings-cup" && fourthKingLoser && (
                <strong>{fourthKingLoser} จั่ว K ใบสุดท้าย · รับแก้วกลาง</strong>
              )}
              <div className={styles.score}>
                <span>จั่ว <b>{discardPile.length}</b> ใบ</span>
                <span>บัดดี้ <b>{activeMates.length}</b> คู่</span>
                <span>กฎ <b>{activeJackRules.length}</b> ข้อ</span>
              </div>
              <div className={setup.sheet}>
                <header><h2>ไพ่ของแต่ละคน</h2><span aria-hidden="true">♠ <i>♥ ♦</i> ♣</span></header>
                {players.map(name => {
                  const cards = getCardsForPlayer(name);
                  return (
                    <div className={styles.result} key={name}>
                      <strong>{name} · {cards.length} ใบ</strong>
                      <div>{cards.map(card => (
                        <span key={card.id} data-suit={card.suit}>{card.rank}{SUIT_SYMBOLS[card.suit]}</span>
                      ))}</div>
                    </div>
                  );
                })}
                <button className={setup.start} onClick={handleRestart}><RefreshIcon /> เริ่มวงใหม่</button>
                <button className={setup.custom} onClick={() => setIsHistoryDrawerOpen(true)}><HistoryIcon /> ดูสรุปไพ่ทั้งหมด</button>
              </div>
            </section>
          )}
        </main>
      )}

      <Dialog
        className={styles.cardDialog}
        open={showTurnHandoff}
        aria-labelledby="drunk-deck-next-player"
        maxWidth={false}
        slotProps={{ paper: { className: styles.turnHandoffPaper } }}
      >
        <button
          type="button"
          className={`${styles.cardFace} ${styles.cardBack} ${styles.turnHandoffCard}`}
          aria-label="จั่วไพ่"
          onClick={handleDrawCard}
        >
          <LocalBarIcon className={styles.cardBackIcon} />
          <span id="drunk-deck-next-player" className={styles.turnHandoffTitle}>
            <span>ถึงตาของ</span>{" "}
            <strong>{players[activePlayerIndex]}</strong>
          </span>
        </button>
      </Dialog>

      {/* 3D CARD DISPLAY DIALOG MODAL */}
      <Dialog
        className={styles.cardDialog}
        open={isCardModalOpen}
        aria-label="ไพ่ที่จั่ว"
        onClose={handleDismissCardModal}
        maxWidth="xs"
        fullWidth
        slotProps={{
          paper: {
            className: styles.cardDialogPaper,
            style: {
              backgroundColor: "transparent",
            },
          },
        }}
      >
        <DialogContent
          className={styles.cardDialogContent}
          sx={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "flex-start",
            position: "relative",
          }}
        >
          <IconButton
            className={styles.cardDialogClose}
            aria-label="ปิดหน้าต่างไพ่"
            onClick={handleDismissCardModal}
          >
            <CloseIcon fontSize="small" />
          </IconButton>

          {/* 3D Rotating Card Container */}
          <Box
            className={styles.cardStage}
            sx={{
              perspective: "1000px",
            }}
          >
            <Box
              className={styles.card3d}
              sx={{
                position: "relative",
                transformStyle: "preserve-3d",
                transition:
                  "transform 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
                transform: isCardFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
              }}
            >
              <Box
                className={`${styles.cardFace} ${styles.cardBack} ${styles.revealCardBack}`}
                aria-hidden={isCardFlipped}
              >
                <LocalBarIcon className={styles.cardBackIcon} />
                <Typography variant="h5" sx={{ fontFamily: "Outfit, sans-serif", fontWeight: 900 }}>
                  DRUNK DECK
                </Typography>
              </Box>

              {currentCard && (
                <Box
                  className={`${styles.cardFace} ${styles.cardFront}`}
                  data-suit={currentCard.suit}
                  inert={!isCardFlipped}
                  data-interactive={canAdvanceCard}
                  onClick={() => handleCloseCardModal()}
                >
                  <button
                    type="button"
                    className={styles.cardAdvance}
                    aria-label={cardActionLabel}
                    disabled={!canAdvanceCard}
                  />
                  <div className={styles.cardIndex}>
                    <span>{currentCard.rank}</span>
                    <span>{SUIT_SYMBOLS[currentCard.suit]}</span>
                  </div>

                  <div className={styles.cardRule}>
                    <div className={styles.cardRuleText}>
                      <span className={styles.cardRuleSuit} aria-hidden="true">
                        {SUIT_SYMBOLS[currentCard.suit]}
                      </span>
                      <Typography component="h3" className={styles.cardRuleTitle}>
                        {currentCard.ruleTitle}
                      </Typography>
                      <Typography component="p" className={styles.cardRuleDescription}>
                        {currentCard.ruleDesc}
                      </Typography>
                      {gameMode === "kings-cup" && currentCard.rank === "K" && kingsCount === 4 && (
                        <Typography component="p" className={styles.cardKingNotice}>
                          คุณจั่ว K ใบที่สี่และต้องดื่มแก้วกลาง
                        </Typography>
                      )}
                    </div>
                  </div>

                  <div className={styles.cardFooter}>
                    <Typography component="p" className={styles.cardPlayer}>
                      ผู้เล่น · {players[activePlayerIndex]}
                    </Typography>
                    {currentCard.effect !== "none" && currentCard.effect !== "mate" &&
                      currentCard.effect !== "rule" && (
                      <Typography component="p" className={styles.cardEffect}>
                        {CARD_EFFECTS[currentCard.effect].label}
                      </Typography>
                    )}

                    {currentCard.effect === "mate" && (
                      <FormControl fullWidth size="small" onClick={(event) => event.stopPropagation()}>
                        <InputLabel id="mate-select-label">เลือกบัดดี้</InputLabel>
                        <Select
                          labelId="mate-select-label"
                          value={selectedMate}
                          label="เลือกบัดดี้"
                          onChange={(event) => setSelectedMate(event.target.value)}
                        >
                          {players
                            .filter((_, index) => index !== activePlayerIndex)
                            .map((name) => <MenuItem key={name} value={name}>{name}</MenuItem>)}
                        </Select>
                      </FormControl>
                    )}

                    {currentCard.effect === "rule" && (
                      <TextField
                        fullWidth
                        size="small"
                        label="ตั้งกฎประจำวง"
                        value={newCustomJackRule}
                        onClick={(event) => event.stopPropagation()}
                        onChange={(event) => setNewCustomJackRule(event.target.value)}
                      />
                    )}

                    {currentCard.effect === "mini-game" && (
                      <button
                        type="button"
                        className={styles.cardSkip}
                        onClick={(event) => {
                          event.stopPropagation();
                          handleCloseCardModal(false);
                        }}
                      >
                        {endsRound ? "ข้ามมินิเกมและจบรอบ" : "ข้ามมินิเกม"}
                      </button>
                    )}
                  </div>

                  <div
                    className={`${styles.cardIndex} ${styles.cardIndexBottom}`}

                    aria-hidden="true"
                  >
                    <span>{currentCard.rank}</span>
                    <span>{SUIT_SYMBOLS[currentCard.suit]}</span>
                  </div>
                </Box>
              )}
            </Box>
          </Box>
        </DialogContent>
      </Dialog>

      {/* MINI GAME DIALOG */}
      <Dialog
        className={styles.mini}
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
            color: "#143932",
            fontFamily: "Outfit, sans-serif",
            fontWeight: 800,
          }}
        >
          {selectedMiniGame ? "มินิเกม" : "เลือกมินิเกม"} · {players[activePlayerIndex]}
        </DialogTitle>
        <DialogContent>
          {!selectedMiniGame ? (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
              <Typography sx={{ color: "#52695e", mb: 1 }}>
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
                    color: "#143932",
                    borderColor: colors.border,
                  }}
                >
                  <span className={styles.gameIcon}>{game.icon}</span> {game.title}
                </MuiButton>
              ))}
              <MuiButton
                variant="outlined"
                onClick={() => openMiniGame("custom")}
                sx={{
                  justifyContent: "flex-start",
                  p: 2,
                  textAlign: "left",
                  color: "#115341",
                  borderColor: "#115341",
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
                sx={{ color: "#52695e", mb: 1 }}
              >
                ← กลับไปเลือกเกม
              </MuiButton>
              <Typography
                variant="h5"
                sx={{ color: "#975114", fontWeight: 800, mb: 1.5 }}
              >
                {selectedCatalogMiniGame?.title}
                {selectedMiniGame === "custom" &&
                  (customMiniGameName.trim() || "✨ มินิเกมที่คิดเอง")}
              </Typography>
              {selectedMiniGame === "math-blitz" ? (
                !mathGameStarted ? (
                  <Box
                    sx={{ display: "flex", flexDirection: "column", gap: 2 }}
                  >
                    <Typography sx={{ color: "#143932", lineHeight: 1.7 }}>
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
                        color: "#975114",
                        fontSize: "2rem",
                        fontWeight: 900,
                      }}
                    >
                      {mathScore} คะแนน
                    </Typography>
                    <Typography
                      sx={{ color: "#b32c40", fontWeight: 800, mt: 1 }}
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
                      {finishMiniGameLabel}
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
                    <Typography sx={{ color: "#975114", fontWeight: 800 }}>
                      เวลา {mathTimeLeft.toFixed(1)} วินาที · คะแนน {mathScore}
                    </Typography>
                    <Typography
                      sx={{
                        color: "#143932",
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
                            color: "#143932",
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
                    <Typography sx={{ color: "#143932", lineHeight: 1.7 }}>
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
                        "& .MuiInputBase-input": { color: "#143932" },
                        "& .MuiInputLabel-root": {
                          color: "#52695e",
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
                    <Typography sx={{ color: "#52695e" }}>
                      ตาของคุณ {players[countingPlayerIndex]} · เลขล่าสุด{" "}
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
                            color: "#143932",
                            borderColor: colors.border,
                          }}
                        >
                          +{amount} ตัว
                        </MuiButton>
                      ))}
                    </Box>
                    {countingTargetVisible ? (
                      <Typography sx={{ color: "#975114", fontWeight: 800 }}>
                        เลขเป้าหมายคือ {countingTarget}
                      </Typography>
                    ) : (
                      <MuiButton
                        variant="text"
                        onClick={() => setCountingTargetVisible(true)}
                        sx={{ color: "#52695e" }}
                      >
                        เปิดดูเลขที่กำหนด
                      </MuiButton>
                    )}
                    {countingLoser && (
                      <Typography
                        sx={{
                          color: "#b32c40",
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
                        {finishMiniGameLabel}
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
                          "& .MuiInputBase-input": { color: "#143932" },
                          "& .MuiInputLabel-root": {
                            color: "#52695e",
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
                          "& .MuiInputBase-input": { color: "#143932" },
                          "& .MuiInputLabel-root": {
                            color: "#52695e",
                          },
                        }}
                      />
                    </Box>
                  )}
                  <Typography
                    sx={{ color: "#143932", lineHeight: 1.7, mb: 2 }}
                  >
                    {selectedCatalogMiniGame?.rules}
                    {selectedMiniGame === "custom" &&
                      customMiniGameRules.trim()}
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{ color: "#52695e" }}
                  >
                    ผู้เล่นที่จั่วการ์ด: คุณ {players[activePlayerIndex]}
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
                    {finishMiniGameLabel}
                  </MuiButton>
                </>
              )}
            </Box>
          )}
        </DialogContent>
      </Dialog>

      {/* DRAWN HISTORY DRAWER */}
      <Drawer
        className={styles.history}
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
              color: "#143932",
              display: "flex",
              alignItems: "center",
              gap: 1,
            }}
          >
            <HistoryIcon sx={{ color: "#115341" }} />
            ประวัติการจั่วไพ่ ({discardPile.length} ใบ)
          </Typography>
          <IconButton
            onClick={() => setIsHistoryDrawerOpen(false)}
            size="small"
            sx={{ color: "#52695e" }}
          >
            <CloseIcon />
          </IconButton>
        </Box>

        {discardPile.length === 0 ? (
          <Typography
            variant="body2"
            sx={{ color: "#52695e", textAlign: "center", py: 4 }}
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
            {discardPile.map((card) => (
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
                    backgroundColor: "#fff",
                    flexShrink: 0,
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{
                      fontWeight: 800,
                      fontSize: "0.75rem",
                      color: card.suit === "hearts" || card.suit === "diamonds" ? "#b32c40" : "#142e35",
                    }}
                  >
                    {card.rank}
                  </Typography>
                  <Typography
                    sx={{
                      color: card.suit === "hearts" || card.suit === "diamonds" ? "#b32c40" : "#142e35",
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
                      color: "#143932",
                      fontWeight: 700,
                      fontSize: "0.85rem",
                    }}
                  >
                    {card.ruleTitle}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      color: "#115341",
                      display: "block",
                      fontWeight: 700,
                    }}
                  >
                    ผู้จั่ว: {card.drawnBy ?? "ไม่ทราบชื่อ"}
                    {card.effect !== "none" && ` · ${CARD_EFFECTS[card.effect].label}`}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      color: "#52695e",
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
            component="span"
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
            เมื่อเปลี่ยนเอฟเฟกต์ ข้อความตัวอย่างจะปรับตามเอฟเฟกต์ที่เลือก
            และข้อความที่คุณแก้เองจะยังอยู่ โหมด King&apos;s Cup จบรอบเมื่อจั่ว K ใบที่สี่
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
                  <TextField
                    select
                    fullWidth
                    size="small"
                    label={`เอฟเฟกต์ไพ่ ${rank}`}
                    value={rule.effect}
                    onChange={(event) => {
                      setCustomRules({
                        ...customRules,
                        [rank]: updateRuleCopy(rule, event.target.value as CardEffect, rulePreset),
                      });
                    }}
                    sx={{ mt: 2 }}
                  >
                    {Object.entries(CARD_EFFECTS).map(([effect, copy]) => (
                      <MenuItem key={effect} value={effect}>{copy.label}</MenuItem>
                    ))}
                  </TextField>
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
