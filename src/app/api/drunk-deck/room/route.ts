import { requireVerifiedAccount } from "@/lib/account-server";
import { createHash, randomInt, randomUUID } from "node:crypto";
import { createCustomRules, createDeck, standardCards } from "@/lib/drunk-deck";
import { maxHandSize, ROOM_CODE, type RoomResponse, type RoomSession } from "@/lib/drunk-deck-room";
import { readRoom, roomExpiry, writeRoom, type StoredRoom } from "@/lib/drunk-deck-room-store";
import { normalizeVisitorName } from "@/lib/visitor-profile";

export const runtime = "nodejs";

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const headers = { "Cache-Control": "no-store" };
const fail = (error: string, status = 400) => Response.json({ error }, { status, headers });
const digest = (token: string) => createHash("sha256").update(token).digest("hex");
const newSeat = (name: string) => {
  const token = randomUUID();
  return { token, player: { id: randomUUID(), credential: digest(token), name, angels: 0 } };
};

function response(room: StoredRoom, playerId: string, session?: RoomSession) {
  const body: RoomResponse = {
    view: {
      code: room.code, revision: room.revision, phase: room.phase,
      playerId, hostId: room.hostId, activeId: room.activeId,
      dealRevision: room.phase === "private" ? room.dealRevision ?? room.revision : undefined,
      openedCounts: room.phase === "private" && playerId === room.hostId ? room.openedCounts : undefined,
      hands: room.phase === "revealed" ? room.hands
        : room.phase === "private" && room.hands ? { [playerId]: room.hands[playerId] } : undefined,
      remaining: room.hands ? 52 - room.players.length * room.hands[playerId].length : room.deck.length, kings: room.kings, gameMode: room.gameMode,
      preset: room.preset, card: room.card, history: room.history, buddies: room.buddies,
      rules: room.rules, questionMaster: room.questionMaster, miniGame: room.miniGame,
      players: room.players.map(({ id, name, angels }) => ({ id, name, angels })),
    },
    session,
  };
  return Response.json(body, { headers });
}

function resetRound(room: StoredRoom) {
  delete room.hands;
  delete room.dealRevision;
  delete room.openedCounts;
  room.gameMode = "full-deck";
  room.deck = [];
  room.history = [];
  room.card = null;
  room.kings = 0;
  room.buddies = [];
  room.rules = [];
  room.miniGame = null;
  room.questionMaster = null;
  room.activeId = room.players[0].id;
  for (const player of room.players) player.angels = 0;
}

function finishTurn(room: StoredRoom) {
  if (!room.deck.length || (room.gameMode === "kings-cup" && room.kings === 4)) {
    room.phase = "finished";
    return;
  }

  const active = room.players.findIndex((player) => player.id === room.activeId);
  room.activeId = room.players[(active + 1) % room.players.length].id;
  room.phase = "handoff";
}

function applyAction(room: StoredRoom, player: StoredRoom["players"][number], input: Record<string, unknown>) {
  const { action } = input;
  if (action === "start" || action === "reset" || action === "deal") {
    if (player.id !== room.hostId) return fail("เฉพาะคนเปิดห้องเท่านั้น", 403);
    if (action === "deal") {
      if ((room.phase !== "lobby" && room.phase !== "revealed") || room.players.length < 2) {
        return fail("แจกไพ่ได้เมื่อมีอย่างน้อย 2 คนในห้องพักหรือหลังเฉลย", 409);
      }
      const { count } = input;
      if (typeof count !== "number" || !Number.isInteger(count) || count < 1 || count > maxHandSize(room.players.length)) {
        return fail("จำนวนไพ่ต่อคนไม่ถูกต้องหรือไพ่ไม่พอ");
      }
      resetRound(room);
      const pool = standardCards();
      room.dealRevision = room.revision + 1;
      room.hands = {};
      for (const seat of room.players) {
        room.hands[seat.id] = Array.from({ length: count }, () => pool.splice(randomInt(pool.length), 1)[0]);
      }
      room.gameMode = "deal";
      room.phase = "private";
      return;
    }
    if (action === "reset" && (room.phase === "finished" || room.phase === "revealed")) {
      resetRound(room);
      room.phase = "lobby";
      return;
    }
    if (action !== "start" || room.phase !== "lobby" || room.players.length < 2) {
      return fail("เริ่มเกมได้เมื่อมีอย่างน้อย 2 คนในห้องพัก", 409);
    }
    if ((input.gameMode !== "full-deck" && input.gameMode !== "kings-cup") ||
      (input.preset !== "standard" && input.preset !== "drinking")) {
      return fail("รูปแบบเกมไม่ถูกต้อง");
    }
    resetRound(room);
    room.gameMode = input.gameMode;
    room.preset = input.preset;
    room.deck = createDeck(createCustomRules(room.preset));
    room.phase = "handoff";
    return;
  }

  if (action === "use-angel") {
    if (room.phase === "lobby" || room.phase === "finished" || player.angels === 0) {
      return fail("ยังใช้การ์ดนางฟ้าไม่ได้", 409);
    }
    player.angels -= 1;
    return;
  }

  if (player.id !== room.activeId) return fail("ยังไม่ถึงตาของคุณ", 403);

  if (action === "draw" && room.phase === "handoff") {
    const card = room.deck.pop();
    if (!card) return fail("ไม่มีไพ่เหลือ", 409);
    room.card = { ...card, drawnBy: player.name };
    room.phase = "card";
    if (card.rank === "K") room.kings += 1;
    if (card.effect === "angel") player.angels += 1;
    if (card.effect === "question") room.questionMaster = player.name;
    return;
  }

  if (action === "complete" && room.phase === "card" && room.card) {
    const card = room.card;
    if (card.effect === "mate") {
      const mate = room.players.find(({ id }) => id === input.mateId && id !== player.id);
      if (!mate) return fail("เลือกบัดดี้ก่อนส่งตา");
      room.buddies = room.buddies.filter((pair) => pair.player !== player.name && pair.mate !== player.name);
      room.buddies.push({ player: player.name, mate: mate.name });
    }
    if (card.effect === "rule" && typeof input.rule === "string" && input.rule.trim()) {
      room.rules.push(`${player.name}: ${input.rule.trim().slice(0, 160)}`);
    }
    if (card.effect === "mini-game" && input.miniGame) {
      const { title, rules } = input.miniGame as Record<string, unknown>;
      if (typeof title !== "string" || typeof rules !== "string" || !title.trim() || !rules.trim()) {
        return fail("กรอกชื่อและกติกามินิเกม");
      }
      room.miniGame = { title: title.trim().slice(0, 100), rules: rules.trim().slice(0, 600) };
    }
    room.history.unshift(card);
    room.card = null;
    if (room.miniGame) room.phase = "mini-game";
    else finishTurn(room);
    return;
  }

  if (action === "finish-mini-game" && room.phase === "mini-game") {
    room.miniGame = null;
    finishTurn(room);
    return;
  }

  return fail("คำสั่งนี้ใช้ไม่ได้ในสถานะปัจจุบัน", 409);
}

export async function POST(request: Request) {
  const denied = await requireVerifiedAccount(request);
  if (denied) return denied;
  const raw = await request.text();
  if (raw.length > 4096) return fail("ข้อมูลยาวเกินกำหนด", 413);

  let input: Record<string, unknown>;
  try {
    input = JSON.parse(raw);
  } catch {
    return fail("ข้อมูลไม่ถูกต้อง");
  }
  if (!input || typeof input !== "object" || Array.isArray(input)) return fail("ข้อมูลไม่ถูกต้อง");

  try {
    if (input.action === "create") {
      const name = normalizeVisitorName(input.name);
      if (!name) return fail("ใส่ชื่อเล่น 1–24 ตัวอักษร");
      const { player, token } = newSeat(name);
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const code = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("");
        const room: StoredRoom = {
          code, phase: "lobby", revision: 0, hostId: player.id, activeId: player.id, players: [player],
          deck: [], history: [], card: null, kings: 0, gameMode: "full-deck", preset: "drinking",
          buddies: [], rules: [], questionMaster: null, miniGame: null, expiresAt: roomExpiry(),
        };
        if (await writeRoom(room)) return response(room, player.id, { code, token });
      }
      return fail("สร้างห้องไม่สำเร็จ ลองใหม่อีกครั้ง", 503);
    }

    const code = typeof input.code === "string" ? input.code.trim().toUpperCase() : "";
    if (!ROOM_CODE.test(code)) return fail("ใส่รหัสห้อง 6 ตัวให้ถูกต้อง");

    const room = await readRoom(code);
    if (!room || room.expiresAt <= Date.now()) return fail("ไม่พบห้อง หรือห้องหมดอายุแล้ว", 404);
    const revision = room.revision;
    if (input.action === "join") {
      const name = normalizeVisitorName(input.name);
      if (!name) return fail("ใส่ชื่อเล่น 1–24 ตัวอักษร");
      if (room.phase !== "lobby") return fail("รอบนี้เริ่มแล้ว ใช้เครื่องเดิมเพื่อกลับเข้าเล่น", 409);
      if (room.players.length >= 16) return fail("ห้องรองรับผู้เล่นสูงสุด 16 คน", 409);
      if (room.players.some((player) => player.name.toLowerCase() === name.toLowerCase())) {
        return fail("ชื่อเล่นนี้มีคนใช้ในห้องแล้ว", 409);
      }
      const { player, token } = newSeat(name);
      room.players.push(player);
      room.revision += 1;
      room.expiresAt = roomExpiry();
      if (!await writeRoom(room, revision)) return fail("ห้องเพิ่งอัปเดต ลองเข้าห้องอีกครั้ง", 409);
      return response(room, player.id, { code, token });
    }

    if (typeof input.token !== "string" || input.token.length !== 36) {
      return fail("ไม่พบสิทธิ์เข้าห้องบนอุปกรณ์นี้", 403);
    }
    const credential = digest(input.token);
    const player = room.players.find((seat) => seat.credential === credential);
    if (!player) return fail("ไม่พบสิทธิ์เข้าห้องบนอุปกรณ์นี้", 403);
    const dealRevision = room.dealRevision ?? revision;
    if (input.action === "state") {
      // Polls repeat the latest total, so a concurrent write can safely win.
      const count = input.openedCount;
      if (room.phase === "private" && room.hands && input.dealRevision === dealRevision &&
          typeof count === "number" && Number.isInteger(count) && count <= room.hands[player.id].length &&
          count > (room.openedCounts?.[player.id] ?? 0)) {
        const updated = {
          ...room, dealRevision, revision: revision + 1, expiresAt: roomExpiry(),
          openedCounts: { ...room.openedCounts, [player.id]: count },
        };
        if (await writeRoom(updated, revision)) return response(updated, player.id);
      }
      return response(room, player.id);
    }

    // Progress updates advance the room revision without changing the deal.
    if (input.action === "reveal") {
      if (room.phase !== "private" || (input.dealRevision ?? input.revision) !== dealRevision) {
        return fail("รอบแจกไพ่เปลี่ยนแล้ว", 409);
      }
      if (player.id !== room.hostId) return fail("เฉพาะคนเปิดห้องเท่านั้น", 403);
      let latest = room;
      for (let attempt = 0; attempt < 3; attempt++) {
        const revealed: StoredRoom = {
          ...latest, phase: "revealed", revision: latest.revision + 1, expiresAt: roomExpiry(),
        };
        if (await writeRoom(revealed, latest.revision)) return response(revealed, player.id);
        const next = await readRoom(code);
        if (!next || next.phase !== "private" || next.dealRevision !== dealRevision) break;
        latest = next;
      }
      return fail("สถานะห้องเพิ่งเปลี่ยน ลองอีกครั้ง", 409);
    }
    if (input.revision !== revision) return fail("สถานะห้องเพิ่งเปลี่ยน ลองอีกครั้ง", 409);

    const error = applyAction(room, player, input);
    if (error) return error;
    room.revision += 1;
    room.expiresAt = roomExpiry();
    if (!await writeRoom(room, revision)) return fail("สถานะห้องเพิ่งเปลี่ยน ลองอีกครั้ง", 409);
    return response(room, player.id);
  } catch (error) {
    console.error("Drunk Deck room storage error", error instanceof Error ? error.message : "unknown");
    return fail("เซิร์ฟเวอร์ห้องออนไลน์ยังไม่พร้อม ลองใหม่อีกครั้ง", 503);
  }
}
