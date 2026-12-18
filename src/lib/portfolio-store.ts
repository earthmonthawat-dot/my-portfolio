import "server-only";
import { createClient } from "@supabase/supabase-js";
import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import { randomUUID } from "node:crypto";

const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
export const cloud =
  key && process.env.PORTFOLIO_CLOUD === "true"
    ? createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;
const file = ".data/portfolio.json";
type Data = Record<string, Record<string, unknown>>;
let queue: Promise<unknown> = Promise.resolve();
function local<T>(fn: (data: Data) => T, write = false) {
  const op = queue.then(async () => {
    if (process.env.NODE_ENV === "production")
      throw Error("Cloud storage required");
    let data: Data = {};
    try {
      data = JSON.parse(await readFile(file, "utf8"));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    }
    const result = fn(data);
    if (write) {
      await mkdir(".data", { recursive: true });
      const tmp = file + randomUUID();
      await writeFile(tmp, JSON.stringify(data), { mode: 0o600 });
      await rename(tmp, file);
    }
    return result;
  });
  queue = op.catch(() => {});
  return op;
}
const table = "portfolio_records";
export async function saveRecord(
  bucket: string,
  id: string,
  value: unknown,
  once = false,
) {
  if (!cloud)
    return local((data) => {
      const rows = (data[bucket] ??= {});
      if (!once || !Object.hasOwn(rows, id)) rows[id] = value;
    }, true);
  const { error } = await cloud
    .from(table)
    .upsert(
      { bucket, id, value },
      { onConflict: "bucket,id", ignoreDuplicates: once },
    );
  if (error) throw error;
}
export async function getRecord<T>(
  bucket: string,
  id: string,
): Promise<T | undefined> {
  if (!cloud) return local((data) => data[bucket]?.[id] as T | undefined);
  const { data, error } = await cloud
    .from(table)
    .select("value")
    .eq("bucket", bucket)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data?.value;
}
export async function records<T>(bucket: string): Promise<T[]> {
  if (!cloud) return local((data) => Object.values(data[bucket] ?? {}) as T[]);
  const result: T[] = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await cloud
      .from(table)
      .select("value")
      .eq("bucket", bucket)
      .order("id")
      .range(offset, offset + 499);
    if (error) throw error;
    result.push(...data.map((r) => r.value as T));
    if (data.length < 500) return result;
  }
}
export async function removeRecord(bucket: string, id: string) {
  if (!cloud)
    return local((data) => {
      if (data[bucket]) delete data[bucket][id];
    }, true);
  const { error } = await cloud
    .from(table)
    .delete()
    .eq("bucket", bucket)
    .eq("id", id);
  if (error) throw error;
}
