import { cloud, saveRecord } from "./portfolio-store";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import type { VisitorProfile } from "./visitor-profile";

type Visit = VisitorProfile & { path: string; timestamp: string };

type Entry = Visit & { id: string };

const retention = 7 * 24 * 60 * 60 * 1000;
const file = process.env.VISIT_LOG_PATH || resolve(".data/visits.json");
const state = globalThis as typeof globalThis & {
  visitLogQueue?: Promise<unknown>;
  visitLogCleanup?: ReturnType<typeof setInterval>;
};

function withLog<T>(operation: (visits: Entry[]) => T): Promise<T> {
  const next = (state.visitLogQueue ?? Promise.resolve()).then(async () => {
    let entries: Visit[] = [];
    try {
      entries = JSON.parse(await readFile(file, "utf8")) as Visit[];
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }

    const cutoff = Date.now() - retention;
    let migrated = false;
    const current = entries
      .filter((entry) => Date.parse(entry.timestamp) > cutoff)
      .map((entry): Entry => {
        if ("id" in entry && typeof entry.id === "string")
          return entry as Entry;
        migrated = true;
        return { ...entry, id: randomUUID() };
      });
    const result = operation(current);
    if (
      migrated ||
      current.length !== entries.length ||
      current.some((entry, i) => entry !== entries[i])
    ) {
      await mkdir(dirname(file), { recursive: true, mode: 0o700 });
      const tempFile = `${file}.${process.pid}.tmp`;
      await writeFile(tempFile, JSON.stringify(current), { mode: 0o600 });
      await rename(tempFile, file);
    }
    return result;
  });
  state.visitLogQueue = next.catch(() => {});
  return next;
}

export async function recordVisit(visit: Visit) {
  if (cloud) {
    const id = randomUUID();
    await saveRecord("visits", id, { ...visit, id });
    const { error } = await cloud
      .from("portfolio_records")
      .delete()
      .eq("bucket", "visits")
      .lt("created_at", new Date(Date.now() - retention).toISOString());
    if (error) throw error;
    return;
  }
  if (process.env.NODE_ENV === "production")
    throw Error("Cloud storage required");
  state.visitLogCleanup ??= setInterval(
    () => {
      void withLog(() => {}).catch(() =>
        console.error("Visit log cleanup failed"),
      );
    },
    60 * 60 * 1000,
  ).unref();
  return withLog((entries) => {
    entries.push({ ...visit, id: randomUUID() });
  });
}

export async function deleteVisit(id: string) {
  if (cloud) {
    const { data, error } = await cloud
      .from("portfolio_records")
      .delete()
      .eq("bucket", "visits")
      .eq("id", id)
      .select("id");
    if (error) throw error;
    return data.length > 0;
  }
  return withLog((entries) => {
    const index = entries.findIndex((entry) => entry.id === id);
    if (index < 0) return false;
    entries.splice(index, 1);
    return true;
  });
}

export async function readVisits(page: number) {
  const pageSize = 100;
  if (cloud) {
    const start = (page - 1) * pageSize;
    const { data, count, error } = await cloud
      .from("portfolio_records")
      .select("value", { count: "exact" })
      .eq("bucket", "visits")
      .gte("created_at", new Date(Date.now() - retention).toISOString())
      .order("created_at", { ascending: false })
      .range(start, start + pageSize - 1);
    if (error) throw error;
    return { entries: data.map((row) => row.value), total: count };
  }
  return withLog((current) => {
    const end = current.length - (page - 1) * pageSize;
    const entries =
      end > 0 ? current.slice(Math.max(0, end - pageSize), end).reverse() : [];
    return { entries, total: current.length };
  });
}
