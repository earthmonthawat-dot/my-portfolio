import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getRecord, saveRecord } from "./portfolio-store";
import { readGuest } from "./guest-session";
import { normalizeVisitorName } from "./visitor-profile";
export type Profile = {
  id: string;
  name: string;
  email: string;
  avatar: string;
  provider: string;
  lastLogin: string;
  createdAt: string;
};
export async function verified(request: Request) {
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) {
    if (request.headers.has("authorization")) return null;
    const guest = readGuest(request);
    if (!guest || await getRecord<boolean>("suspended", guest.id)) return null;
    return guest;
  }
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token);
  if (error || !user?.email_confirmed_at || !user.email || user.is_anonymous)
    return null;
  const email = user.email.toLowerCase();
  const id = user.id;
  if (await getRecord<boolean>("suspended", id)) return null;
  const owner = process.env.PORTFOLIO_ADMIN_EMAIL?.trim().toLowerCase();
  const pinned = process.env.PORTFOLIO_ADMIN_UUID;
  if (!pinned && owner === email) await saveRecord("config", "admin", id, true);
  const adminId = pinned || (await getRecord<string>("config", "admin"));
  const profile: Profile = {
    id,
    email,
    name:
      normalizeVisitorName(user.user_metadata.full_name) ||
      normalizeVisitorName(email.split("@")[0]) ||
      "Member",
    provider: user.app_metadata.provider || "email",
    avatar:
      typeof user.user_metadata.avatar_url === "string"
        ? user.user_metadata.avatar_url
        : "",
    createdAt: user.created_at,
    lastLogin: user.last_sign_in_at || user.created_at,
  };
  return { ...profile, admin: adminId === id && (!owner || owner === email) };
}
export async function requireVerifiedAccount(request: Request) {
  try {
    if (await verified(request)) return null;
  } catch {
    return Response.json({ error: "ตรวจสอบบัญชีไม่ได้" }, { status: 503 });
  }
  return Response.json({ error: "เข้าสู่ระบบก่อนใช้งาน" }, { status: 401 });
}
