import { NextResponse } from "next/server";
import { guestCookie, guestMaxAge, issueGuest } from "@/lib/guest-session";
import { normalizeVisitorName } from "@/lib/visitor-profile";

export async function POST(request: Request) {
  const input = await request.json().catch(() => null);
  const options = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };
  if (input?.action === "logout") {
    const response = NextResponse.json({ ok: true });
    response.cookies.set(guestCookie, "", { ...options, maxAge: 0 });
    return response;
  }
  const name = normalizeVisitorName(input?.name);
  if (!name) return NextResponse.json({ error: "กรอก Username 1–24 ตัวอักษร" }, { status: 400 });
  try {
    const response = NextResponse.json({ ok: true });
    response.cookies.set(guestCookie, issueGuest(name), { ...options, maxAge: guestMaxAge });
    return response;
  } catch {
    return NextResponse.json({ error: "ระบบ Guest ยังไม่พร้อมใช้งาน" }, { status: 503 });
  }
}
