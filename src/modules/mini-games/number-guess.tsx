"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient, type RealtimeChannel } from "@supabase/supabase-js";
import {
  ArrowLeft,
  Check,
  Crown,
  Infinity,
  Target,
  Timer,
  UserRound,
  LoaderCircle,
  Play,
  Trophy,
  Users,
  Wifi,
} from "lucide-react";
import Link from "next/link";
import { useVisitorName } from "@/components/atoms/VisitorGate";
import NumberGuessInvite from "./number-guess-invite";
import NumberGuessReveal from "./number-guess-reveal";
import styles from "./number-guess-stage.module.css";

import { SideQuest, RoundBadge, QuestResult, avatar, Controls, Party, pickLabel, Rules } from "./guess-controls";
import { rollRound, type Special, type Parity, emojis, evaluate, validPick, type PickNumber, type Power, type Reaction } from "@/lib/guess-rules";

type Phase = "lobby" | "guessing" | "reveal";
type PlayerRole = "setter" | "guesser";

type Guess = PickNumber & { playerId: string; points?: number; combo?: number; parity?: Parity; parityBonus?: number };

type SharedGame = {
  ownerId: string;
  setterId: string | null;
  phase: Phase;
  puzzleId: string | null;
  guessCount: number;
  submittedPlayerIds?: string[];
  guesses: Guess[];
  target: number | null;
  winnerIds: string[];
  round?: number;
  special?: Special;
  voted?: string[];
  used?: Record<string, Power[]>;
  streaks?: Record<string, number>;
  scores: Record<string, number>;
};

type Player = {
  playerId: string;
  name: string;
};

const MIN_NUMBER = 1;
const MAX_NUMBER = 100;
const ROOM_CHARACTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const initialGame = (ownerId: string, setterId: string | null): SharedGame => ({
  ownerId,
  setterId,
  phase: "lobby",
  puzzleId: null,
  guessCount: 0,
  submittedPlayerIds: [],
  guesses: [],
  target: null,
  winnerIds: [],
  scores: {},
});

function isSharedGame(value: unknown): value is SharedGame {
  if (!value || typeof value !== "object") return false;
  const game = value as Partial<SharedGame>;
  return (
    ["lobby", "guessing", "reveal"].includes(String(game.phase)) &&
    typeof game.ownerId === "string" &&
    (typeof game.setterId === "string" || game.setterId === null) &&
    Array.isArray(game.guesses) &&
    typeof game.scores === "object" &&
    game.scores !== null
  );
}

function makeRoomCode() {
  const random = new Uint8Array(6);
  window.crypto.getRandomValues(random);
  return Array.from(random, (value) => ROOM_CHARACTERS[value % ROOM_CHARACTERS.length]).join("");
}

function RoleChoice({
  value,
  onChange,
  id,
}: {
  value: PlayerRole;
  onChange: (role: PlayerRole) => void;
  id: string;
}) {
  return (
    <fieldset className={styles.roleGrid}>
      <legend className="mb-2 text-sm font-semibold">เลือกบทบาท</legend>
      {(
        [
          ["setter", "ตั้งโจทย์", "กำหนดเลขลับและกดเฉลย", Crown],
          ["guesser", "คนทาย", "ส่งคำทายเพื่อสะสมคะแนน", Target],
        ] as const
      ).map(([role, label, description, Icon]) => (
        <label
          key={role}
          htmlFor={`${id}-${role}`}
          className={`${styles.roleCard} ${value === role ? styles.roleSelected : ""}`}
        >
          <input
            id={`${id}-${role}`}
            type="radio"
            name={`${id}-role`}
            value={role}
            checked={value === role}
            onChange={() => onChange(role)}
            className={styles.roleRadio}
          />
          <span className={styles.roleIcon}><Icon size={22} aria-hidden="true" /></span>
          <span className="min-w-0">
            <span className="block font-bold">{label}</span>
            <span className="mt-1 block text-xs font-normal leading-relaxed text-[var(--muted)]">{description}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

export default function NumberGuessGame({ initialRoomCode = "" }: { initialRoomCode?: string }) {
  const name = useVisitorName();
  const [roomCode, setRoomCode] = useState(initialRoomCode);
  const [selectedRole, setSelectedRole] = useState<PlayerRole>("guesser");
  const [playerId, setPlayerId] = useState("");
  const [isRoomOwner, setIsRoomOwner] = useState(false);
  const [players, setPlayers] = useState<Player[]>([]);
  const [game, setGame] = useState<SharedGame | null>(null);
  const [connection, setConnection] = useState<"idle" | "connecting" | "connected" | "error">("idle");
  const [error, setError] = useState("");
  const [targetInput, setTargetInput] = useState("");
  const [reactions, react] = useState<Reaction[]>([]);
  const [vote, setVote] = useState<{ puzzleId: string | null; side: Parity }>();
  const [lockedGuess, setLockedGuess] = useState("");
  const [myGuessPuzzleId, setMyGuessPuzzleId] = useState<string | null>(null);
  const [confirmRevealPuzzleId, setConfirmRevealPuzzleId] = useState<string | null>(null);
  const [isLocalDevelopment, setIsLocalDevelopment] = useState(false);

  const channelRef = useRef<RealtimeChannel | null>(null);
  const gameRef = useRef<SharedGame | null>(null);
  const playersRef = useRef<Player[]>([]);
  const targetRef = useRef<number | null>(null);
  const pendingGuessesRef = useRef<Guess[]>([]);
  const ownerIdRef = useRef("");
  const presenceReadyRef = useRef(false);
  const publishGameRef = useRef<(next: SharedGame) => void>(() => {});
  const beginPuzzleRef = useRef<(payload: unknown) => void>(() => {});
  const revealPuzzleRef = useRef<(payload: unknown) => void>(() => {});
  const receiveGuessRef = useRef<(payload: unknown) => void>(() => {});
  const requestRoleRef = useRef<(payload: unknown) => void>(() => {});

  useEffect(
    () => () => {
      if (channelRef.current) void channelRef.current.unsubscribe();
    },
    [],
  );

  const publishGame = useCallback((next: SharedGame) => {
    gameRef.current = next;
    setGame(next);
    if (isRoomOwner && channelRef.current) {
      void channelRef.current
        .send({ type: "broadcast", event: "game-state", payload: next })
        .then((status) => {
          if (status !== "ok") setError("ส่งสถานะเกมไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง");
        })
        .catch(() => setError("ส่งสถานะเกมไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง"));
    }
  }, [isRoomOwner]);

  const beginPuzzle = useCallback((payload: unknown) => {
    if (!payload || typeof payload !== "object") return;
    const request = payload as { playerId?: string; target?: number };
    const current = gameRef.current;
    if (
      !current ||
      request.playerId !== current.setterId ||
      !Number.isInteger(request.target) ||
      request.target! < MIN_NUMBER ||
      request.target! > MAX_NUMBER ||
      !["lobby", "reveal"].includes(current.phase)
    ) {
      return;
    }

    targetRef.current = request.target!;
    pendingGuessesRef.current = [];
    publishGameRef.current({
      ...current,
      phase: "guessing",
      special: rollRound((current.round ?? 0) + 1),
      voted: [],
      round: (current.round ?? 0) + 1,
      used: (current.round ?? 0) % 3 === 0 ? {} : current.used,
      puzzleId: window.crypto.randomUUID(),
      guessCount: 0,
      submittedPlayerIds: [],
      guesses: [],
      target: null,
      winnerIds: [],
    });
  }, []);

  const revealPuzzle = useCallback((payload: unknown) => {
    if (!payload || typeof payload !== "object") return;
    const request = payload as { playerId?: string };
    const current = gameRef.current;
    const target = targetRef.current;
    if (
      !current ||
      current.phase !== "guessing" ||
      request.playerId !== current.setterId ||
      target === null
    ) {
      return;
    }

    const scores = { ...current.scores };
    const used = { ...current.used };
    const streaks: Record<string, number> = {};
    const guesses = pendingGuessesRef.current.map(pick => {
      const id = pick.playerId;
      const result = evaluate(pick, target, current.streaks?.[id] ?? 0, 0, current.special, pick.parity);
      scores[id] = (scores[id] ?? 0) + result.points;
      streaks[id] = result.streak;
      if (pick.power) used[id] = [...(used[id] ?? []), pick.power];
      return { ...pick, ...result };
    }).sort((a,b) => a.distance - b.distance);
    const winnerIds = guesses.filter(g => g.distance === guesses[0].distance).map(g => g.playerId);

    publishGameRef.current({
      ...current,
      phase: "reveal",
      target,
      guesses,
      winnerIds,
      scores, used, streaks,
    });
  }, []);

  const receiveVote = useCallback((payload: unknown) => {
    const current = gameRef.current;
    if (!current || current.phase !== "guessing" || !payload || typeof payload !== "object") return;
    const { side, playerId, puzzleId } = payload as Record<string, unknown>;
    if (current.puzzleId !== puzzleId || (side !== "even" && side !== "odd")) return;
    const pick = pendingGuessesRef.current.find(g => g.playerId === playerId);
    if (!pick || pick.parity) return;
    pick.parity = side;
    publishGameRef.current({ ...current, voted: [...(current.voted ?? []), pick.playerId] });
  }, []);

  const receiveGuess = useCallback((payload: unknown) => {
    if (!payload || typeof payload !== "object") return;
    const guess = payload as Partial<Guess> & { puzzleId?: string };
    const current = gameRef.current;
    const player = playersRef.current.find((entry) => entry.playerId === guess.playerId);
    if (
      !current ||
      current.phase !== "guessing" ||
      current.puzzleId !== guess.puzzleId ||
      !player ||
      player.playerId === current.setterId ||
      !validPick(guess as Guess, current.used?.[player.playerId] ?? []) ||
      pendingGuessesRef.current.some((entry) => entry.playerId === player.playerId)
    ) {
      return;
    }

    pendingGuessesRef.current = [
      ...pendingGuessesRef.current,
      { playerId: player.playerId, value: guess.value!, power: guess.power, extra: guess.power === "pair" ? guess.extra : undefined },
    ];
    publishGameRef.current({
      ...current,
      guessCount: pendingGuessesRef.current.length,
      submittedPlayerIds: pendingGuessesRef.current.map((entry) => entry.playerId),
    });
  }, []);

  const requestRole = useCallback((payload: unknown) => {
    if (!payload || typeof payload !== "object") return;
    const request = payload as { playerId?: string; role?: PlayerRole };
    const current = gameRef.current;
    const channel = channelRef.current;
    if (!current || !channel || !request.playerId || request.role !== "setter") return;

    const accepted = !current.setterId && current.phase !== "guessing";
    if (accepted) {
      publishGameRef.current({ ...current, setterId: request.playerId });
    } else if (current.setterId !== request.playerId) {
      void channel.send({
        type: "broadcast",
        event: "role-response",
        payload: { playerId: request.playerId, accepted: false },
      });
    }
  }, []);

  useEffect(() => {
    publishGameRef.current = publishGame;
    beginPuzzleRef.current = beginPuzzle;
    revealPuzzleRef.current = revealPuzzle;
    receiveGuessRef.current = receiveGuess;
    requestRoleRef.current = requestRole;
  }, [beginPuzzle, publishGame, receiveGuess, requestRole, revealPuzzle]);

  const connectToRoom = async (
    code: string,
    playerName: string,
    ownId: string,
    isOwner: boolean,
    requestedRole: PlayerRole,
  ) => {
    if (!supabaseUrl || !supabaseKey) {
      setError("ตั้งค่า Supabase URL และ publishable key ก่อน จึงจะเปิดห้องออนไลน์ได้");
      return;
    }

    setConnection("connecting");
    setError("");
    const previousChannel = channelRef.current;
    channelRef.current = null;
    presenceReadyRef.current = false;
    if (previousChannel) await previousChannel.unsubscribe();
    setPlayerId(ownId);
    setIsRoomOwner(isOwner);
    if (isOwner) ownerIdRef.current = ownId;

    const supabase = createClient(supabaseUrl, supabaseKey);
    const channel = supabase.channel(`number-guess:${code}`, {
      config: {
        broadcast: { self: false },
        presence: { key: ownId },
        private: false,
      },
    });
    channelRef.current = channel;

    channel
      .on("presence", { event: "sync" }, () => {
        if (channelRef.current !== channel) return;
        const presence = channel.presenceState<Player>();
        const uniquePlayers = new Map<string, Player>();
        Object.values(presence)
          .flat()
          .forEach((entry) => {
            if (entry.playerId && entry.name) uniquePlayers.set(entry.playerId, entry);
          });
        const nextPlayers = Array.from(uniquePlayers.values()).sort((a, b) => {
          if (a.playerId === ownerIdRef.current) return -1;
          if (b.playerId === ownerIdRef.current) return 1;
          return a.name.localeCompare(b.name, "th");
        });
        playersRef.current = nextPlayers;
        setPlayers(nextPlayers);

        const current = gameRef.current;
        if (
          isOwner &&
          presenceReadyRef.current &&
          current?.setterId &&
          !nextPlayers.some((player) => player.playerId === current.setterId)
        ) {
          targetRef.current = null;
          pendingGuessesRef.current = [];
          publishGameRef.current({
            ...current,
            setterId: null,
            phase: "lobby",
            puzzleId: null,
            guessCount: 0,
            submittedPlayerIds: [],
            guesses: [],
            target: null,
            winnerIds: [],
          });
        }
      })
      .on("broadcast", { event: "game-state" }, ({ payload }) => {
        if (!isOwner && isSharedGame(payload)) {
          const previousPuzzleId = gameRef.current?.puzzleId;
          gameRef.current = payload;
          setGame(payload);
          ownerIdRef.current = payload.ownerId;
          if (payload.puzzleId !== previousPuzzleId) {
            setMyGuessPuzzleId(null);
          }
        }
      })
      .on("broadcast", { event: "reaction" }, ({ payload }) => {
        if (emojis.includes(payload?.emoji) && typeof payload.id === "string" && playersRef.current.some(p => p.playerId === payload.sender))
          react(list => [...list.slice(-5), payload]);
      })
      .on("broadcast", { event: "parity" }, ({ payload }) => {
        if (isOwner) receiveVote(payload);
      })
      .on("broadcast", { event: "guess" }, ({ payload }) => {
        if (isOwner) receiveGuessRef.current(payload);
      })
      .on("broadcast", { event: "start-puzzle" }, ({ payload }) => {
        if (isOwner) beginPuzzleRef.current(payload);
      })
      .on("broadcast", { event: "reveal-puzzle" }, ({ payload }) => {
        if (isOwner) revealPuzzleRef.current(payload);
      })
      .on("broadcast", { event: "role-request" }, ({ payload }) => {
        if (isOwner) requestRoleRef.current(payload);
      })
      .on("broadcast", { event: "role-response" }, ({ payload }) => {
        if (
          payload &&
          typeof payload === "object" &&
          "playerId" in payload &&
          payload.playerId === ownId &&
          "accepted" in payload &&
          payload.accepted === false
        ) {
          setSelectedRole("guesser");
          setError("มีคนเลือกตั้งโจทย์ไปแล้ว บทบาทนี้เต็มแล้ว คุณเข้าห้องในฐานะคนทายได้");
        }
      })
      .on("broadcast", { event: "request-state" }, () => {
        const current = gameRef.current;
        if (isOwner && current) {
          void channel.send({ type: "broadcast", event: "game-state", payload: current });
        }
      })
      .subscribe((status) => {
        if (channelRef.current !== channel) return;
        if (status === "SUBSCRIBED") {
          void channel.track({ playerId: ownId, name: playerName }).then((trackStatus) => {
            if (channelRef.current !== channel) return;
            if (trackStatus !== "ok") {
              setConnection("error");
              setError("ไม่สามารถเข้าร่วมห้องได้ กรุณาลองอีกครั้ง");
              return;
            }
            setError("");
            setConnection("connected");
            presenceReadyRef.current = true;
            const current = gameRef.current;
            const activePresence = Object.values(channel.presenceState<Player>()).flat();
            if (
              isOwner &&
              current?.setterId &&
              current.setterId !== ownId &&
              !activePresence.some((entry) => entry.playerId === current.setterId)
            ) {
              targetRef.current = null;
              publishGameRef.current({
                ...current,
                setterId: null,
                phase: "lobby",
                puzzleId: null,
                guessCount: 0,
                submittedPlayerIds: [],
                guesses: [],
                target: null,
                winnerIds: [],
              });
            }
            if (!isOwner && requestedRole === "setter") {
              void channel.send({
                type: "broadcast",
                event: "role-request",
                payload: { playerId: ownId, role: requestedRole },
              });
            }
          });
          if (isOwner) {
            publishGameRef.current(gameRef.current ?? initialGame(ownId, null));
          } else {
            void channel.send({
              type: "broadcast",
              event: "request-state",
              payload: { playerId: ownId },
            });
          }
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setConnection("error");
          setError("เชื่อมต่อห้องไม่สำเร็จ ตรวจสอบการตั้งค่า Realtime แล้วลองอีกครั้ง");
        } else if (status === "CLOSED") {
          setConnection("error");
          setError("การเชื่อมต่อห้องถูกปิด กรุณาลองเชื่อมต่ออีกครั้ง");
        }
      });
  };

  const createRoom = async () => {
    const cleanName = name.trim().slice(0, 24);
    if (!cleanName) {
      setError("กรุณาใส่ชื่อเล่นก่อนสร้างห้อง");
      return;
    }
    const ownId = window.crypto.randomUUID();
    const code = makeRoomCode();
    const setterId = selectedRole === "setter" ? ownId : null;
    const state = initialGame(ownId, setterId);
    gameRef.current = state;
    setGame(state);
    setRoomCode(code);
    ownerIdRef.current = ownId;
    setIsRoomOwner(true);
    setIsLocalDevelopment(["localhost", "127.0.0.1", "::1"].includes(window.location.hostname));
    window.history.replaceState(null, "", `/mini-games/number-guess?room=${code}`);
    await connectToRoom(code, cleanName, ownId, true, selectedRole);
  };

  const joinRoom = async () => {
    const cleanName = name.trim().slice(0, 24);
    const code = roomCode.trim().toUpperCase();
    if (!cleanName || !/^[A-HJ-NP-Z2-9]{6}$/.test(code)) {
      setError("ใส่ชื่อเล่นและรหัสห้อง 6 ตัวให้ถูกต้อง");
      return;
    }

    ownerIdRef.current = "";
    setIsRoomOwner(false);
    setGame(null);
    const ownId = window.crypto.randomUUID();
    setIsLocalDevelopment(["localhost", "127.0.0.1", "::1"].includes(window.location.hostname));
    window.history.replaceState(null, "", `/mini-games/number-guess?room=${code}`);
    await connectToRoom(code, cleanName, ownId, false, selectedRole);
  };

  const retryConnection = () => {
    void connectToRoom(roomCode, name.trim().slice(0, 24), playerId, isRoomOwner, selectedRole);
  };

  const startPuzzle = async () => {
    const current = gameRef.current;
    const target = Number(targetInput);
    if (!current || current.setterId !== playerId) return;
    if (!Number.isInteger(target) || target < MIN_NUMBER || target > MAX_NUMBER) {
      setError(`ใส่เลขจำนวนเต็มตั้งแต่ ${MIN_NUMBER} ถึง ${MAX_NUMBER}`);
      return;
    }
    if (playersRef.current.filter((player) => player.playerId !== current.setterId).length === 0) {
      setError("ต้องมีคนทายอย่างน้อย 1 คนก่อนเริ่มโจทย์");
      return;
    }
    setError("");
    setTargetInput("");
    const payload = { playerId, target };
    if (isRoomOwner) {
      beginPuzzleRef.current(payload);
      return;
    }
    const channel = channelRef.current;
    if (!channel) {
      setError("ยังไม่ได้เชื่อมต่อห้อง");
      return;
    }
    const status = await channel.send({ type: "broadcast", event: "start-puzzle", payload });
    if (status !== "ok") setError("เริ่มโจทย์ไม่สำเร็จ กรุณาลองอีกครั้ง");
  };

  const submitGuess = async (pick: PickNumber) => {
    const current = game;
    if (!current || current.phase !== "guessing") return;
    if (myGuessPuzzleId === current.puzzleId) {
      setError("ส่งคำทายโจทย์นี้ไปแล้ว");
      return;
    }
    setError("");
    const payload = { playerId, ...pick, puzzleId: current.puzzleId };
    if (isRoomOwner) {
      receiveGuessRef.current(payload);
      setMyGuessPuzzleId(current.puzzleId);
      setLockedGuess(pickLabel(pick));
      return;
    }
    const channel = channelRef.current;
    if (!channel) {
      setError("ยังไม่ได้เชื่อมต่อห้อง");
      return;
    }
    const status = await channel.send({ type: "broadcast", event: "guess", payload });
    if (status !== "ok") {
      setError("ส่งคำทายไม่สำเร็จ กรุณาลองอีกครั้ง");
      return;
    }
    setMyGuessPuzzleId(current.puzzleId);
    setLockedGuess(pickLabel(pick));
  };

  const reveal = async () => {
    const current = gameRef.current;
    if (!current || current.setterId !== playerId || current.phase !== "guessing") return;
    if (guessesRemaining > 0 && confirmRevealPuzzleId !== current.puzzleId) {
      setConfirmRevealPuzzleId(current.puzzleId);
      return;
    }
    setConfirmRevealPuzzleId(null);
    const payload = { playerId };
    if (isRoomOwner) {
      revealPuzzleRef.current(payload);
      return;
    }
    const channel = channelRef.current;
    if (!channel) {
      setError("ยังไม่ได้เชื่อมต่อห้อง");
      return;
    }
    const status = await channel.send({ type: "broadcast", event: "reveal-puzzle", payload });
    if (status !== "ok") setError("เฉลยโจทย์ไม่สำเร็จ กรุณาลองอีกครั้ง");
  };

  const claimSetterRole = async () => {
    if (!game || game.setterId || game.phase === "guessing") return;
    setError("");
    const payload = { playerId, role: "setter" as const };
    if (isRoomOwner) {
      requestRoleRef.current(payload);
      return;
    }
    const channel = channelRef.current;
    if (!channel) {
      setError("ยังไม่ได้เชื่อมต่อห้อง");
      return;
    }
    const status = await channel.send({ type: "broadcast", event: "role-request", payload });
    if (status !== "ok") setError("ขอรับบทผู้ตั้งโจทย์ไม่สำเร็จ กรุณาลองอีกครั้ง");
  };

  const isSetter = Boolean(game?.setterId && game.setterId === playerId);
  const alreadyGuessed = Boolean(game?.puzzleId && myGuessPuzzleId === game.puzzleId);
  const playerName = (id: string) => players.find((player) => player.playerId === id)?.name ?? "ผู้เล่น";
  const guesserCount = players.filter((player) => player.playerId !== game?.setterId).length;
  const submittedPlayerIds = game?.submittedPlayerIds;
  const guessesRemaining = Array.isArray(submittedPlayerIds)
    ? players.filter((player) =>
        player.playerId !== game?.setterId && !submittedPlayerIds.includes(player.playerId),
      ).length
    : Math.max(0, guesserCount - (game?.guessCount ?? 0));
  const revealConfirmationOpen =
    guessesRemaining > 0 && game?.puzzleId != null && confirmRevealPuzzleId === game.puzzleId;
  const revealedTarget = game?.target;
  const rankedPlayers = players
    .filter((player) => player.playerId !== game?.setterId)
    .map((player) => ({ ...player, score: game?.scores[player.playerId] ?? 0 }))
    .sort((a, b) => b.score - a.score);
  const hasSupabaseConfig =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    );

  return (
    <main className={`min-h-screen px-4 py-6 sm:px-6 ${styles.stage} ${styles.continuous}`}>
      <div className="mx-auto w-full max-w-3xl">
        <nav className={styles.gameNav} aria-label="เมนูเกม">
          <Link href="/mini-games/number-guess/modes" className={styles.gameBack}>
            <ArrowLeft size={18} aria-hidden="true" /> เลือกโหมด
          </Link>
          <Link href="/mini-games/number-guess/live" className={styles.switchMode}>
            <Timer size={16} aria-hidden="true" /> ห้องสด 3 ข้อ
          </Link>
        </nav>

        <header hidden={game?.phase === "guessing"} className={`${styles.gameHeader} ${game ? styles.gameHeaderCompact : ""}`}>
          <div className={styles.gameIcon} aria-hidden="true">
            <Infinity size={32} strokeWidth={2.5} />
          </div>
          <div>
            <h1>เล่นต่อเนื่อง</h1>
            <p>ทายเลข 1–100 · ไม่จำกัดรอบ</p>
          </div>
        </header>

        {!hasSupabaseConfig ? (
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface-raised)] p-6 shadow-[var(--glass-shadow)] sm:p-8">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent)]/10 text-[var(--accent)]">
              <Wifi size={24} />
            </div>
            <h2 className="text-xl font-bold">ต้องเชื่อมต่อ Supabase ก่อน</h2>
            <p className="mt-2 leading-7 text-[var(--muted)]">
              เกมนี้ใช้ Supabase Realtime เพื่อให้เพื่อนต่างอุปกรณ์เห็นห้องเดียวกัน
              ตั้งค่าตัวแปรด้านล่างในไฟล์ <code>.env.local</code> แล้วเริ่มเซิร์ฟเวอร์ใหม่
            </p>
            <pre className="mt-4 overflow-x-auto rounded-2xl bg-black/5 p-4 text-sm leading-6 dark:bg-white/5">
              <code>NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co{"\n"}NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key</code>
            </pre>
            <p className="mt-4 text-sm leading-6 text-[var(--muted)]">
              รองรับ anon key เดิมด้วย ห้ามนำ service role หรือ secret key มาใส่ในเว็บ
            </p>
          </section>
        ) : !game && playerId && connection !== "error" ? (
          <section className="flex items-center gap-4 rounded-3xl border border-[var(--border)] bg-[var(--surface-raised)] p-6 shadow-[var(--glass-shadow)]">
            <LoaderCircle className="shrink-0 animate-spin text-[var(--accent)]" size={24} />
            <div>
              <h2 className="font-bold">กำลังเข้าร่วมห้อง {roomCode}</h2>
              <p className="mt-1 text-sm text-[var(--muted)]">รอรับสถานะเกมจากเจ้าของห้อง...</p>
            </div>
          </section>
        ) : !game ? (
          <section className={styles.entryCard}>
            <div className={styles.entryHeading}>
              <h2>เข้าร่วมเล่นเกม</h2>
              <span className={styles.playerChip}>
                <UserRound size={16} aria-hidden="true" />
                <span className="truncate">{name}</span>
              </span>
            </div>
            <RoleChoice id="player" value={selectedRole} onChange={setSelectedRole} />
            <label className="text-sm font-semibold">
              รหัสห้อง <span className="font-normal text-[var(--muted)]">(ใช้เมื่อเข้าร่วมห้อง)</span>
              <input
                value={roomCode}
                onChange={(event) => setRoomCode(event.target.value.toUpperCase().slice(0, 6))}
                maxLength={6}
                placeholder="เช่น 4K7P9A"
                className={styles.roomInput}
              />
            </label>
            <div className={styles.entryActions}>
              <button
                type="button"
                onClick={createRoom}
                disabled={connection === "connecting"}
                className={styles.createButton}
              >
                {connection === "connecting" ? <LoaderCircle className="animate-spin" size={18} /> : <Users size={18} />}
                สร้างห้อง
              </button>
              <button
                type="button"
                onClick={joinRoom}
                disabled={connection === "connecting"}
                className={styles.joinButton}
              >
                {connection === "connecting" ? <LoaderCircle className="animate-spin" size={16} /> : <ArrowLeft className="rotate-180" size={16} />}
                {connection === "error" && playerId ? "ลองเข้าร่วมอีกครั้ง" : "เข้าร่วม"}
              </button>
            </div>
          </section>
        ) : (
          <section className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface-raised)] shadow-[var(--glass-shadow)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4 sm:px-7">
              <div>
                <div className="text-xs font-bold tracking-widest text-[var(--muted)]">รหัสห้อง</div>
                <div className={`mt-1 font-mono font-black tracking-[0.14em] ${styles.roomCode}`}>{roomCode}</div>
              </div>
              <NumberGuessInvite path="/mini-games/number-guess" code={roomCode} disabled={connection !== "connected"} />
            </div>

            <div className="grid gap-4 p-3 sm:p-5">
              <Party reactions={reactions} phase={game.phase} names={new Map(players.map(p => [p.playerId,p.name]))}
                send={emoji => {
                  const payload = { id: crypto.randomUUID(), sender: playerId, emoji };
                  react(list => [...list.slice(-5), payload]);
                  void channelRef.current?.send({ type: "broadcast", event: "reaction", payload });
                }} />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--muted)]">
                  <span className={`h-2.5 w-2.5 rounded-full ${connection === "connected" ? "bg-[var(--success)]" : "bg-[var(--warning)]"}`} />
                  {connection === "connected" ? "เชื่อมต่อแล้ว" : connection === "error" ? "เชื่อมต่อไม่สำเร็จ" : "กำลังเชื่อมต่อ"}
                  <Users size={16} className="ml-2" /> {players.length} คน
                </div>
                <div className="text-sm font-bold text-[var(--muted)]">
                  {isSetter ? "บทบาท: คนตั้งโจทย์" : "บทบาท: คนทาย"}
                </div>
              </div>

              {connection === "error" && (
                <button
                  type="button"
                  onClick={retryConnection}
                  className="justify-self-start rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-bold hover:bg-[var(--surface-soft)]"
                >
                  ลองเชื่อมต่ออีกครั้ง
                </button>
              )}

              {isLocalDevelopment && game.phase === "lobby" && (
                <p className="rounded-xl border border-[var(--warning)]/30 bg-[var(--warning)]/10 px-4 py-3 text-sm leading-6">
                  เว็บกำลังเปิดบน localhost ลิงก์นี้ใช้ได้เฉพาะเครื่องนี้ เพื่อนที่ใช้อุปกรณ์อื่นจะเข้าไม่ได้จนกว่าจะใช้ URL สาธารณะ
                </p>
              )}

              {game.phase === "lobby" && (
                <div className="rounded-2xl bg-[var(--surface-soft)] p-5 sm:p-6">
                  <h2 className="text-xl font-bold">{isSetter ? "พร้อมตั้งโจทย์" : "รอคนตั้งโจทย์"}</h2>
                  <p className="mt-2 leading-7 text-[var(--muted)]">
                    {isSetter
                      ? "กำหนดเลขลับ 1–100 แล้วเริ่มโจทย์ได้เมื่อมีคนทายเข้าห้อง"
                      : game.setterId
                        ? `รอ ${playerName(game.setterId)} ตั้งเลขลับ`
                        : "ยังไม่มีคนรับบทตั้งโจทย์ เลือกบทบาทนี้ตอนเข้าห้องเพื่อเริ่มเล่น"}
                  </p>
                  {isSetter && (
                    <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto]">
                      <label className="text-sm font-semibold">
                        ตั้งเลขลับ (1–100)
                        <input
                          type="number"
                          min={MIN_NUMBER}
                          max={MAX_NUMBER}
                          step={1}
                          value={targetInput}
                          onChange={(event) => setTargetInput(event.target.value)}
                          placeholder="เลขนี้จะไม่แสดงให้คนทายเห็น"
                          className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 outline-none focus:border-[var(--accent)]"
                        />
                      </label>
                      <button
                        onClick={startPuzzle}
                        disabled={guesserCount === 0 || connection !== "connected"}
                        className="inline-flex min-h-12 items-center justify-center gap-2 self-end rounded-xl bg-[var(--accent)] px-5 py-3 font-bold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Play size={17} /> เริ่มโจทย์
                      </button>
                    </div>
                  )}
                  {!game.setterId && !isSetter && (
                    <div className="mt-4 rounded-xl border border-[var(--warning)]/30 bg-[var(--warning)]/10 p-4">
                      <p className="text-sm font-semibold">ยังไม่มีคนตั้งโจทย์ในห้อง</p>
                      <button
                        onClick={claimSetterRole}
                        className="mt-3 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-2 text-sm font-bold transition hover:bg-[var(--surface-soft)]"
                      >
                        <Crown size={16} /> รับบทผู้ตั้งโจทย์
                      </button>
                    </div>
                  )}
                </div>
              )}

              {game.phase !== "lobby" && <RoundBadge special={game.special} />}
              {game.phase === "guessing" && (
                <div className="rounded-2xl bg-[var(--surface-soft)] p-5 sm:p-6">
                  <h2 className={`text-3xl font-black ${styles.question}`}>รอบ {game.round} · {isSetter ? "กำลังรับคำทาย" : "ทายเลขลับ"}</h2>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    {isSetter
                      ? `ได้รับคำทายแล้ว ${game.guessCount} จาก ${game.guessCount + guessesRemaining} คน`
                      : "ตอบเป็นเลขจำนวนเต็ม 1–100 เมื่อพร้อมแล้วคนตั้งโจทย์จะเป็นผู้เฉลย"}
                  </p>
                  {!isSetter && (
                    alreadyGuessed ? (
                      <><div className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--success)]/10 px-4 py-3 font-semibold text-[var(--success)]">
                        <Check size={18} /> ล็อกคำทาย {lockedGuess} แล้ว
                      </div>
                      <SideQuest choice={vote?.puzzleId === game.puzzleId ? vote.side : undefined}
                        disabled={!submittedPlayerIds?.includes(playerId) || connection !== "connected"}
                        send={async side => {
                          const payload = { side, puzzleId: game.puzzleId, playerId };
                          if (isRoomOwner) receiveVote(payload);
                          else if (await channelRef.current?.send({ type: "broadcast", event: "parity", payload }) !== "ok") {
                            setError("ส่งโบนัสไม่สำเร็จ ลองอีกครั้ง");
                            return;
                          }
                          setVote(payload);
                        }} /></>
                    ) : (
                      <Controls key={game.puzzleId} submit={submitGuess} disabled={connection !== "connected"}
                        used={game.used?.[playerId]} id={playerId} score={game.scores[playerId] ?? 0} streak={game.streaks?.[playerId]} />
                    )
                  )}
                  {isSetter && (
                    <div className="mt-5">
                      <p className="mb-2 text-sm">เลือกคู่คี่แล้ว {game.voted?.length ?? 0} จาก {game.guessCount} คน · กดเฉลยเพื่อปิดรับโบนัส</p>
                      {revealConfirmationOpen && (
                        <p role="status" className="mb-3 rounded-xl bg-[var(--warning)]/10 px-4 py-3 text-sm">
                          ยังมีคนทายอีก {guessesRemaining} คนที่ไม่ได้ส่งคำตอบ หากเฉลยตอนนี้ รอบจะจบทันที
                        </p>
                      )}
                      <div className="flex flex-wrap gap-3">
                        {revealConfirmationOpen && (
                          <button
                            type="button"
                            onClick={() => setConfirmRevealPuzzleId(null)}
                            className="min-h-12 rounded-xl border border-[var(--border)] px-5 py-3 font-bold"
                          >
                            รอคำทายต่อ
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={reveal}
                          disabled={connection !== "connected"}
                          className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 font-bold text-white hover:brightness-110 disabled:opacity-50"
                        >
                          <Check size={17} /> {revealConfirmationOpen ? "ยืนยันเฉลย" : "เฉลยโจทย์"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {game.phase === "reveal" && revealedTarget != null && (
                <div className="rounded-2xl bg-[var(--surface-soft)] p-5 sm:p-6">
                  <div className="text-sm font-bold tracking-widest text-[var(--muted)]">เฉลยคำตอบ</div>
                  <div className="my-4"><NumberGuessReveal answer={revealedTarget} guesses={game.guesses.map(g => ({ ...g, id: g.playerId }))} /></div>
                  <p className="font-semibold">
                    {game.winnerIds.length
                      ? `ใกล้ที่สุด: ${game.winnerIds.map(playerName).join(", ")}`
                      : "ไม่มีคนส่งคำทายโจทย์นี้"}
                  </p>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {game.guesses.map((guess) => {
                      const { distance } = evaluate(guess, revealedTarget, 0);
                      const points = guess.points ?? 0;
                      return (
                        <div key={guess.playerId} className="rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-sm">
                          <div className="break-words font-semibold">{avatar(guess.playerId)} {playerName(guess.playerId)}</div>
                          <div className="mt-1 flex flex-wrap justify-between gap-2 text-[var(--muted)]">
                            <span>ทาย {pickLabel(guess)} · {distance === 0 ? "เป๊ะ!" : `ห่าง ${distance}`}</span>
                            <span className="font-bold">+{points} แต้ม {guess.combo ? "🔥 รวมคอมโบ 200" : ""}</span>
                          </div>
                          <QuestResult {...guess} />
                        </div>
                      );
                    })}
                    {!game.guesses.length && <p className="text-sm text-[var(--muted)]">ยังไม่มีคำตอบ</p>}
                  </div>
                  {isSetter && (
                    <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto]">
                      <label className="text-sm font-semibold">
                        เลขลับถัดไป (1–100)
                        <input
                          type="number"
                          min={MIN_NUMBER}
                          max={MAX_NUMBER}
                          step={1}
                          value={targetInput}
                          onChange={(event) => setTargetInput(event.target.value)}
                          placeholder="เลือกเลขใหม่"
                          className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 outline-none focus:border-[var(--accent)]"
                        />
                      </label>
                      <button
                        onClick={startPuzzle}
                        disabled={connection !== "connected"}
                        className="inline-flex min-h-12 items-center justify-center gap-2 self-end rounded-xl bg-[var(--accent)] px-5 py-3 font-bold text-white transition hover:brightness-110 disabled:opacity-50"
                      >
                        <Play size={17} /> โจทย์ถัดไป
                      </button>
                    </div>
                  )}
                  {!isSetter && <p className="mt-5 text-sm font-semibold text-[var(--muted)]">รอคนตั้งโจทย์เริ่มโจทย์ถัดไป</p>}
                </div>
              )}

              <div className="rounded-2xl border border-[var(--border)] p-4">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-bold">
                  <Users size={16} /> ผู้เล่นในห้อง
                </h3>
                <ul className="flex flex-wrap gap-2">
                  {players.map((player) => (
                    <li key={player.playerId} className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-soft)] px-3 py-1.5 text-sm font-semibold">
                      {player.playerId === game.setterId && <Crown size={14} className="text-[var(--warning)]" />}
                      {avatar(player.playerId)} {player.name} {game.submittedPlayerIds?.includes(player.playerId) && "✓"}
                      <span className="text-xs text-[var(--muted)]">
                        {player.playerId === playerId ? "(คุณ)" : player.playerId === game.setterId ? "(คนตั้งโจทย์)" : "(คนทาย)"}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-[var(--border)] p-4">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-bold">
                  <Trophy size={16} className="text-[var(--warning)]" /> คะแนนสะสม
                </h3>
                <ol key={game.phase} className={`grid gap-2 sm:grid-cols-2 ${styles.ranks}`}>
                  {rankedPlayers.map((player) => (
                    <li key={player.playerId} className="flex items-center justify-between rounded-xl bg-[var(--surface-soft)] px-4 py-3 text-sm">
                      <span className="font-semibold">{rankedPlayers.findIndex(p => p.score === player.score) + 1}. {avatar(player.playerId)} {player.name}</span>
                      <span className="font-mono font-black">{player.score} แต้ม</span>
                    </li>
                  ))}
                  {!rankedPlayers.length && <li className="text-sm text-[var(--muted)]">ยังไม่มีคนทาย</li>}
                </ol>
              </div>
            </div>
          </section>
        )}

        <Rules />

        {error && (
          <div role="alert" className="mt-4 rounded-2xl border border-[var(--error)]/30 bg-[var(--error)]/10 px-4 py-3 text-sm font-semibold text-[var(--error)]">
            {error}
          </div>
        )}

        {game && (
          <p className="mt-5 text-center text-xs leading-5 text-[var(--muted)]">
            เกมจะดำเนินต่อเมื่อคนตั้งโจทย์เริ่มโจทย์ใหม่ ห้องนี้เป็นแบบชั่วคราว หากเจ้าของห้องปิดหน้าเว็บ เกมจะหยุด
          </p>
        )}
      </div>
    </main>
  );
}
