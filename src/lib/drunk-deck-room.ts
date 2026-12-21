import type { Card, GameMode, RulePreset } from "./drunk-deck";

export type RoomSession = { code: string; token: string };
export type RoomPlayer = { id: string; name: string; angels: number };
export type RoomMiniGame = { title: string; rules: string };
export const maxHandSize = (players: number) => Math.min(5, Math.floor(52 / players));
export type RoomView = {
  code: string;
  revision: number;
  phase: "lobby" | "handoff" | "card" | "mini-game" | "finished" | "private" | "revealed";
  dealRevision?: number;
  openedCounts?: Record<string, number>;
  hands?: Record<string, Pick<Card, "rank" | "suit">[]>;
  hostId: string;
  playerId: string;
  players: RoomPlayer[];
  activeId: string;
  remaining: number;
  kings: number;
  gameMode: GameMode | "deal";
  preset: RulePreset;
  card: Card | null;
  history: Card[];
  buddies: { player: string; mate: string }[];
  rules: string[];
  questionMaster: string | null;
  miniGame: RoomMiniGame | null;
};

export type RoomAction =
  | { action: "deal"; count: number }
  | { action: "reveal" }
  | { action: "start"; gameMode: GameMode; preset: RulePreset }
  | { action: "draw" | "finish-mini-game" | "use-angel" | "reset" }
  | { action: "complete"; mateId?: string; rule?: string; miniGame?: RoomMiniGame };

export type RoomResponse = { view: RoomView; session?: RoomSession };

export const ROOM_CODE = /^[A-HJ-NP-Z2-9]{6}$/;
