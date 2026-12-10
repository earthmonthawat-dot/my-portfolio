import { createHash, timingSafeEqual } from "node:crypto";
import { isVisitorId, normalizeVisitorName, VISIT_ADMIN_NAME } from "@/lib/visitor-profile";
import { readVisits, recordVisit } from "@/lib/visit-log-store";

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

export async function POST(request: Request) {
  const visit = await request.json().catch(() => null);
  const name = normalizeVisitorName(visit?.name);

  if (visit?.action === "read") {
    const adminSecret = process.env.VISIT_LOG_ADMIN_KEY;
    if (!adminSecret) return Response.json({ error: "ยังไม่ได้ตั้งรหัสผ่านผู้ดูแลบนเซิร์ฟเวอร์" }, { status: 503 });
    if (
      name !== VISIT_ADMIN_NAME ||
      typeof visit.secret !== "string" || visit.secret.length > 256 ||
      !timingSafeEqual(digest(adminSecret), digest(visit.secret))
    ) {
      return Response.json({ error: "ไม่มีสิทธิ์ดูประวัติการเข้าชม" }, { status: 403 });
    }

    const page = Number.isSafeInteger(visit.page) && visit.page > 0 ? visit.page : 1;
    try {
      return Response.json(await readVisits(page), { headers: { "Cache-Control": "no-store" } });
    } catch {
      return Response.json({ error: "อ่านประวัติการเข้าชมไม่สำเร็จ" }, { status: 503 });
    }
  }

  if (!name || !isVisitorId(visit?.visitorId) ||
      typeof visit.path !== "string" || !/^\/(?!\/)[a-z0-9_/%-]{0,255}$/i.test(visit.path)) {
    return new Response(null, { status: 400 });
  }

  try {
    await recordVisit({ name, visitorId: visit.visitorId, path: visit.path, timestamp: new Date().toISOString() });
    return new Response(null, { status: 204 });
  } catch {
    console.error("Visit log write failed");
    return new Response(null, { status: 503 });
  }
}
