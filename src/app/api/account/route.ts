import { verified, type Profile } from "@/lib/account-server";
import {
  cloud,
  getRecord,
  records,
  removeRecord,
  saveRecord,
} from "@/lib/portfolio-store";
import { normalizeVisitorName } from "@/lib/visitor-profile";
import type { RecordBill } from "@/modules/bill-splitter/bill";
const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });
const validId = (s: unknown) =>
  typeof s === "string" && /^[a-f0-9-]{36}$/i.test(s);
function isBill(b: RecordBill) {
  return (
    b &&
    typeof b.restaurant === "string" &&
    Number.isSafeInteger(b.id) &&
    Number.isFinite(Date.parse(b.createdAt)) &&
    Array.isArray(b.people) &&
    b.people.every(
      (p) => typeof p?.name === "string" && Number.isSafeInteger(p.id),
    ) &&
    Array.isArray(b.items) &&
    b.items.every(
      (i) =>
        typeof i?.name === "string" &&
        Number.isFinite(i.price) &&
        Array.isArray(i.personIds) &&
        (!i.quantity || Number.isSafeInteger(i.quantity)),
    ) &&
    Array.isArray(b.paid) &&
    [b.service, b.vat, b.discount].every((v) => typeof v === "string")
  );
}
export async function POST(request: Request) {
  try {
    const user = await verified(request);
    if (!user) return fail("กรุณาเข้าสู่ระบบ หรือบัญชีถูกระงับ", 401);
    const raw = await request.text();
    if (raw.length > 500000) return fail("ข้อมูลใหญ่เกินไป");
    const { action, bill, id, names, owner, suspended } = JSON.parse(raw) || {};
    if (
      owner !== undefined &&
      (!user.admin ||
        !validId(owner) ||
        !["delete", "inventory"].includes(action))
    )
      return fail("เฉพาะผู้ดูแล", 403);
    const bucket = "bills:" + (owner ?? user.id);
    if (action === "inventory" && user.admin) {
      const rows = await records<RecordBill>(bucket);
      return Response.json(
        rows.map(({ id, restaurant, createdAt }) => ({
          id,
          restaurant,
          createdAt,
        })),
      );
    }
    if (action === "me") {
      await saveRecord("profiles", user.id, user);
      return Response.json({ ...user, cloud: !!cloud });
    }
    if (action === "list") {
      return Response.json({
        history: (await records<RecordBill>(bucket)).sort(
          (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
        ),
        friends: (await getRecord("friends", user.id)) ?? [],
      });
    }
    if (action === "friends") {
      if (
        !Array.isArray(names) ||
        names.length > 100 ||
        !names.every(normalizeVisitorName)
      )
        return fail("กรอกชื่อเพื่อน 1–24 ตัวอักษร ไม่เกิน 100 คน");
      await saveRecord("friends", user.id, [
        ...new Set(names.map(normalizeVisitorName)),
      ]);
    } else if (action === "save") {
      if (!isBill(bill)) return fail("ข้อมูลบิลไม่ถูกต้อง");
      await saveRecord(bucket, String(bill.id), bill, true);
    } else if (!user.admin) return fail("เฉพาะผู้ดูแล", 403);
    else if (action === "delete" && Number.isSafeInteger(id)) {
      await removeRecord(bucket, String(id));
    } else if (action === "members") {
      const users = await records<Profile>("profiles");
      const blocked = new Set(await records<string>("suspended"));
      return Response.json(
        users.map((p) => ({
          ...p,
          suspended: blocked.has(p.id),
          admin: p.id === user.id,
        })),
      );
    } else if (
      action === "status" &&
      validId(id) &&
      id !== user.id &&
      typeof suspended === "boolean" &&
      (await getRecord("profiles", id))
    ) {
      if (suspended) await saveRecord("suspended", id, id);
      else await removeRecord("suspended", id);
    } else return fail("คำขอไม่ถูกต้อง");
    return Response.json({ ok: true });
  } catch {
    return fail("ติดต่อระบบบัญชีไม่ได้ โปรดตรวจสอบการตั้งค่า", 503);
  }
}
