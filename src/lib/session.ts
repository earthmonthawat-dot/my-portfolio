import { createClient, type SupabaseClient } from "@supabase/supabase-js";
let client: SupabaseClient | undefined;
export function auth() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw Error("ยังไม่ได้เชื่อมต่อ Supabase");
  client ??= createClient(url, key, {
    auth: { flowType: "pkce", storageKey: "portfolio-login" },
  });
  return client.auth;
}
export async function authorization(): Promise<Record<string, string>> {
  const session = (await auth().getSession()).data.session;
  return session ? { Authorization: "Bearer " + session.access_token } : {};
}
export async function accountRequest(input: object) {
  const result = await fetch("/api/account", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(await authorization()) },
    body: JSON.stringify(input),
  });
  const data = await result.json();
  if (!result.ok) throw Error(data.error || "เชื่อมต่อบัญชีไม่สำเร็จ");
  return data;
}
