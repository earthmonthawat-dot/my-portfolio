import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { normalizeVisitorName } from "./visitor-profile";

export const guestCookie = "portfolio-guest";
export const guestMaxAge = 7 * 24 * 60 * 60;

function signature(value: string) {
  const key = process.env.PORTFOLIO_GUEST_SECRET;
  if (!key || key.length < 32) throw new Error("Guest session signing key missing");
  return createHmac("sha256", key).update(value).digest("base64url");
}

export function issueGuest(name: string) {
  const payload = Buffer.from(JSON.stringify({
    id: randomUUID(),
    name,
    createdAt: new Date().toISOString(),
    expiresAt: Date.now() + guestMaxAge * 1000,
  })).toString("base64url");
  return payload + "." + signature(payload);
}

export function readGuest(request: Request) {
  try {
    const cookie = request.headers.get("cookie")?.split(";").map(s => s.trim())
      .find(s => s.startsWith(guestCookie + "="))?.slice(guestCookie.length + 1);
    if (!cookie) return null;
    const [payload, supplied, extra] = cookie.split(".");
    if (!payload || !supplied || extra) return null;
    const expected = signature(payload);
    if (expected.length !== supplied.length ||
      !timingSafeEqual(Buffer.from(expected), Buffer.from(supplied))) return null;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!normalizeVisitorName(data.name) || !/^[a-f0-9-]{36}$/i.test(data.id) ||
      !Number.isFinite(data.expiresAt) || data.expiresAt <= Date.now()) return null;
    return {
      id: String(data.id), name: String(data.name), email: "", avatar: "",
      provider: "guest", createdAt: String(data.createdAt),
      lastLogin: String(data.createdAt), admin: false,
    };
  } catch { return null; }
}
