import { mkdirSync, readFileSync, readdirSync, renameSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";
import type { Card } from "./drunk-deck";
import type { RoomView, RoomPlayer } from "./drunk-deck-room";

export type StoredRoom = Omit<RoomView, "playerId" | "remaining" | "players"> & {
  players: (RoomPlayer & { credential: string })[];
  deck: Card[];
  expiresAt: number;
};

const directory = resolve(process.env.DRUNK_DECK_ROOM_DIRECTORY || ".data/drunk-deck");
const lifetime = 24 * 60 * 60 * 1000;
export const roomExpiry = () => Date.now() + lifetime;

function getDatabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  if (process.env.VERCEL) throw new Error("Drunk Deck shared storage is missing");
  return null;
}

function readLocalRoom(code: string): StoredRoom | null {
  try {
    return JSON.parse(readFileSync(resolve(directory, code + ".json"), "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export async function readRoom(code: string): Promise<StoredRoom | null> {
  const db = getDatabase();
  if (!db) return readLocalRoom(code);
  const { data, error } = await db.from("drunk_deck_rooms").select("room").eq("code", code).maybeSingle();
  if (error) throw error;
  return data?.room ?? null;
}

// The local store is for a single Node server. Supabase guards changes across server instances.
export async function writeRoom(room: StoredRoom, previousRevision?: number) {
  const db = getDatabase();
  if (db) {
    const row = { code: room.code, revision: room.revision, expires_at: new Date(room.expiresAt).toISOString(), room };
    if (previousRevision === undefined) {
      const { error } = await db.from("drunk_deck_rooms").insert(row);
      if (error?.code === "23505") return false;
      if (error) throw error;
      return true;
    }
    const { data, error } = await db.from("drunk_deck_rooms").update(row)
      .eq("code", room.code).eq("revision", previousRevision).select("code").maybeSingle();
    if (error) throw error;
    return Boolean(data);
  }

  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const file = resolve(directory, room.code + ".json");
  if (previousRevision === undefined) {
    for (const name of readdirSync(directory)) {
      if (!/^[A-Z2-9]{6}\.json$/.test(name)) continue;
      const entry = resolve(directory, name);
      if (statSync(entry).mtimeMs < Date.now() - lifetime) unlinkSync(entry);
    }
    try {
      writeFileSync(file, JSON.stringify(room), { flag: "wx", mode: 0o600 });
      return true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "EEXIST") return false;
      throw error;
    }
  }

  if (readLocalRoom(room.code)?.revision !== previousRevision) return false;
  const temporary = file + ".tmp";
  writeFileSync(temporary, JSON.stringify(room), { mode: 0o600 });
  renameSync(temporary, file);
  return true;
}
