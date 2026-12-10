import { randomInt, randomUUID } from "node:crypto";

type Phase = "lobby" | "question" | "reveal" | "finished";

export type LiveQuestion = { prompt: string; answer: number; seconds: number };
export type LiveSession = { code: string; token: string };

type Player = { id: string; name: string; score: number };
type Result = { id: string; guess: number; distance: number; points: number };

export type LiveView = {
  code: string;
  host: boolean;
  playerId: string | null;
  phase: Phase;
  round: number;
  prompt: string | null;
  deadline: number | null;
  duration: number | null;
  serverTime: number;
  submitted: number;
  ownGuess: number | null;
  players: Player[];
  answer: number | null;
  results: Result[];
};

type Room = {
  hostToken: string;
  players: Map<string, Player>;
  questions: LiveQuestion[];
  phase: Phase;
  index: number;
  deadline: number | null;
  guesses: Map<string, number>;
  results: Result[];
  expiresAt: number;
};

const roomLifetime = 2 * 60 * 60 * 1000;
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const store = globalThis as typeof globalThis & { numberGuessLiveRooms?: Map<string, Room> };
const rooms = (store.numberGuessLiveRooms ??= new Map<string, Room>());

const fail = (message: string, status = 400) => ({ status, body: { error: message } });
const ok = (body: LiveView | LiveSession) => ({ status: 200, body });
const isIntegerInRange = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;

function reveal(room: Room) {
  const answer = room.questions[room.index].answer;
  const closest = Math.min(...Array.from(room.guesses.values(), (guess) => Math.abs(guess - answer)));
  room.results = [];
  for (const player of room.players.values()) {
    const guess = room.guesses.get(player.id);
    if (guess === undefined) continue;
    const distance = Math.abs(guess - answer);
    const points = distance === closest ? (distance === 0 ? 2 : 1) : 0;
    player.score += points;
    room.results.push({ id: player.id, guess, distance, points });
  }
  room.results.sort((a, b) => a.distance - b.distance);
  room.phase = "reveal";
}

export function playLiveGame(input: unknown) {
  if (!input || typeof input !== "object") return fail("ข้อมูลไม่ถูกต้อง");
  const { action, code, token, name, questions, guess, round } = input as Record<string, unknown>;
  const now = Date.now();

  if (action === "create") {
    if (!Array.isArray(questions) || questions.length !== 3) return fail("ต้องมีโจทย์ 3 ข้อ");
    const validQuestions: LiveQuestion[] = [];
    for (const item of questions) {
      const prompt = typeof item?.prompt === "string" ? item.prompt.trim() : "";
      if (!prompt || prompt.length > 160 || !isIntegerInRange(item.answer, 1, 100) ||
          !isIntegerInRange(item.seconds, 5, 60)) {
        return fail("ใส่โจทย์ เลขเฉลย 1–100 และเวลา 5–60 วินาทีให้ครบ");
      }
      validQuestions.push({ prompt, answer: item.answer, seconds: item.seconds });
    }
    for (const [key, room] of rooms) {
      if (room.expiresAt <= now) rooms.delete(key);
    }
    if (rooms.size >= 200) return fail("ห้องเต็มชั่วคราว กรุณาลองใหม่", 503);
    let roomCode: string;
    do {
      roomCode = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("");
    } while (rooms.has(roomCode));
    const hostToken = randomUUID();
    rooms.set(roomCode, {
      hostToken, players: new Map(), questions: validQuestions, phase: "lobby",
      index: -1, deadline: null, guesses: new Map(), results: [], expiresAt: now + roomLifetime,
    });
    return ok({ code: roomCode, token: hostToken });
  }

  if (typeof code !== "string") return fail("ใส่รหัสห้อง");
  const room = rooms.get(code);
  if (!room || room.expiresAt <= now) return fail("ไม่พบห้อง หรือห้องหมดอายุแล้ว", 404);

  if (action === "join") {
    const playerName = typeof name === "string" ? name.trim() : "";
    if (!playerName || playerName.length > 24) return fail("ใส่ชื่อเล่นไม่เกิน 24 ตัวอักษร");
    if (room.phase !== "lobby") return fail("เกมเริ่มไปแล้ว", 409);
    if (room.players.size >= 30) return fail("ห้องรองรับผู้เล่นสูงสุด 30 คน", 409);
    if (Array.from(room.players.values()).some((player) => player.name === playerName)) {
      return fail("ชื่อนี้มีคนใช้แล้ว", 409);
    }
    const playerToken = randomUUID();
    room.players.set(playerToken, { id: randomUUID(), name: playerName, score: 0 });
    return ok({ code, token: playerToken });
  }

  const host = token === room.hostToken;
  const player = typeof token === "string" ? room.players.get(token) : undefined;
  if (!host && !player) return fail("ไม่พบสิทธิ์เข้าห้อง", 403);

  if (room.phase === "question" && room.deadline !== null && now >= room.deadline) reveal(room);

  if (action === "advance") {
    if (!host) return fail("เฉพาะโฮสต์เท่านั้นที่เริ่มรอบได้", 403);
    if (round !== room.index + 1 || (room.phase !== "lobby" && room.phase !== "reveal")) {
      return fail("สถานะรอบเปลี่ยนแล้ว", 409);
    }
    if (room.players.size === 0) return fail("รอผู้เล่นเข้าห้องอย่างน้อย 1 คน", 409);
    if (room.index + 1 === room.questions.length) {
      room.phase = "finished";
    } else {
      room.index += 1;
      room.phase = "question";
      room.deadline = now + room.questions[room.index].seconds * 1000;
      room.guesses.clear();
      room.results = [];
    }
  } else if (action === "guess") {
    if (!player) return fail("เฉพาะผู้เล่นเท่านั้นที่ส่งคำทายได้", 403);
    if (room.phase !== "question" || round !== room.index + 1) return fail("รอบนี้ปิดรับคำทายแล้ว", 409);
    if (!isIntegerInRange(guess, 1, 100)) return fail("ใส่จำนวนเต็ม 1–100");
    if (room.guesses.has(player.id)) return fail("ส่งคำทายรอบนี้แล้ว", 409);
    room.guesses.set(player.id, guess);
    if (room.guesses.size === room.players.size) reveal(room);
  } else if (action !== "state") {
    return fail("ไม่รู้จักคำสั่งนี้");
  }

  const question = room.questions[room.index];
  const revealed = room.phase === "reveal" || room.phase === "finished";
  return ok({
    code, host, playerId: player?.id ?? null, phase: room.phase, round: room.index + 1,
    prompt: question?.prompt ?? null,
    deadline: room.phase === "question" ? room.deadline : null,
    duration: room.phase === "question" ? question.seconds : null,
    serverTime: now,
    submitted: room.guesses.size,
    ownGuess: player ? (room.guesses.get(player.id) ?? null) : null,
    players: Array.from(room.players.values()).sort((a, b) => b.score - a.score),
    answer: revealed ? question.answer : null,
    results: revealed ? room.results : [],
  });
}
