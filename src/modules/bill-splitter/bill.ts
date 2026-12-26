export type Person = { id: number; name: string };
export type Item = {
  id: number;
  name: string;
  price: number;
  quantity?: number;
  personIds: number[];
};
export type Bill = {
  restaurant: string;
  people: Person[];
  items: Item[];
  discount: string;
  percent: boolean;
  service: string;
  vat: string;
  host: number;
  paid: number[];
};
export type RecordBill = Bill & { id: number; createdAt: string };
export const empty: Bill = {
  restaurant: "",
  people: [],
  items: [],
  discount: "",
  percent: false,
  service: "",
  vat: "",
  host: 0,
  paid: [],
};
export const money = (cents: number) =>
  "฿" +
  (cents / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export const valid = (v: string) => /^\d{1,7}(\.\d{1,2})?$/.test(v);
const cents = (value: number) => Math.round(value * 100);
export const cost = (item: Item) => cents(item.price) * (item.quantity ?? 1);
export function calculate(b: Bill) {
  const subtotal = b.items.reduce((s, i) => s + cost(i), 0);
  const discount = b.percent
    ? Math.round((subtotal * Number(b.discount)) / 100)
    : cents(Number(b.discount));
  const net = subtotal - discount;
  const service = Math.round((net * Number(b.service)) / 100);
  const vat = Math.round(((net + service) * Number(b.vat)) / 100);
  const total = net + service + vat;
  const invalid =
    [b.discount, b.service, b.vat].some((v) => v !== "" && !valid(v)) ||
    [b.service, b.vat, ...(b.percent ? [b.discount] : [])].some(
      (v) => Number(v) > 100,
    ) ||
    discount > subtotal;
  const missing = b.items.some((i) => !i.personIds.length);
  const error = invalid
    ? "ตรวจสอบส่วนลดและอัตราเปอร์เซ็นต์"
    : missing
      ? "เลือกคนหารให้ครบทุกรายการ"
      : "";
  // Allocate the final total by original shares, rounding only cumulative boundaries.
  let accumulated = 0,
    allocated = 0;
  const shares = b.people.map((p, index) => {
    const base = b.items.reduce(
      (s, i) =>
        s + (i.personIds.includes(p.id) ? cost(i) / i.personIds.length : 0),
      0,
    );
    accumulated += base;
    const boundary =
      !subtotal || error
        ? 0
        : index === b.people.length - 1
          ? total
          : Math.round((accumulated / subtotal) * total);
    const amount = boundary - allocated;
    allocated = boundary;
    return { ...p, amount: Math.ceil(amount / 100) * 100 };
  });
  const roundedTotal = shares.reduce((sum, person) => sum + person.amount, 0);
  return { subtotal, discount, service, vat, total, roundedTotal, shares, error };
}
export function parseReceipt(text: string) {
  return text
    .split("\n")
    .flatMap<Pick<Item, "name" | "quantity" | "price">>((line) => {
      const match = line.trim().match(/^(.+?)\s+฿?([\d,]+(?:\.\d{1,2})?)$/);
      if (
        !match ||
        /total|vat|tax|change|cash|service|discount|ยอดรวม|รวมทั้งสิ้น|รวมเงิน|สุทธิ|ทอน|ส่วนลด|ภาษี|เงินสด/i.test(
          match[1],
        )
      )
        return [];
      const price = match[2].replaceAll(",", "");
      if (!valid(price) || Number(price) <= 0) return [];
      const prefix = match[1].match(/^([1-9]\d{0,2})\s*[x×]\s+(.+)$/i);
      if (prefix && cents(Number(price)) % Number(prefix[1]) === 0) {
        const quantity = Number(prefix[1]);
        return [
          {
            name: prefix[2],
            quantity,
            price: cents(Number(price)) / quantity / 100,
          },
        ];
      }
      return [{ name: match[1], price: Number(price) }];
    });
}
