export type VisitorProfile = { visitorId: string; name: string };

export const VISIT_ADMIN_NAME = "sxdmanz";

export function normalizeVisitorName(value: unknown) {
  if (typeof value !== "string") return null;
  const name = value.trim();
  return name.length >= 1 && name.length <= 24 && !/[\p{Cc}\p{Bidi_Control}]/u.test(name) ? name : null;
}

export function isVisitorId(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{32}$/.test(value);
}
