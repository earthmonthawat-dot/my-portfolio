import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import type { VisitorProfile } from "./visitor-profile";

type Visit = VisitorProfile & { path: string; timestamp: string };

const retention = 7 * 24 * 60 * 60 * 1000;
const file = process.env.VISIT_LOG_PATH || resolve(".data/visits.json");
const state = globalThis as typeof globalThis & { visitLogQueue?: Promise<unknown>; visitLogCleanup?: ReturnType<typeof setInterval> };

function withLog<T>(operation: (visits: Visit[]) => T, newVisit?: Visit): Promise<T> {
  const next = (state.visitLogQueue ?? Promise.resolve()).then(async () => {
    let entries: Visit[] = [];
    try {
      entries = JSON.parse(await readFile(file, "utf8")) as Visit[];
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }

    const cutoff = Date.now() - retention;
    const current = entries.filter((entry) => Date.parse(entry.timestamp) > cutoff);
    if (newVisit) current.push(newVisit);
    if (newVisit || current.length !== entries.length) {
      await mkdir(dirname(file), { recursive: true, mode: 0o700 });
      const tempFile = `${file}.${process.pid}.tmp`;
      await writeFile(tempFile, JSON.stringify(current), { mode: 0o600 });
      await rename(tempFile, file);
    }
    return operation(current);
  });
  state.visitLogQueue = next.catch(() => {});
  return next;
}

export function recordVisit(visit: Visit) {
  state.visitLogCleanup ??= setInterval(() => {
    void withLog(() => {}).catch(() => console.error("Visit log cleanup failed"));
  }, 60 * 60 * 1000).unref();
  return withLog(() => {}, visit);
}

export function readVisits(page: number) {
  const pageSize = 100;
  return withLog((current) => {
    const end = current.length - (page - 1) * pageSize;
    const entries = end > 0 ? current.slice(Math.max(0, end - pageSize), end).reverse() : [];
    return { entries, total: current.length };
  });
}
