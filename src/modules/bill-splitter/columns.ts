export type ScanResult = {
  text: string;
  subtotal?: number;
  units?: number;
  review?: string[];
};

const currency = /฿|\bTHB\b|บาท(?=\s*$)/gi;
const summary =
  /^(?:sub\s*total|grand\s*total|total\b|[il|]?tems?\s*:?\s*\d|รวมเงิน|ยอดรวม|รวมทั้ง|จำนวน\s*:?\s*\d|ปัดเศษ|vat\b|service charge|tax\b|change\b|cash\b|เงินสด|เงินทอน|ภาษี|ส่วนลด|discount\b)/i;
const metadata =
  /^(?:table|guests?|date|time|tel|phone|receipt|order|invoice|staff|cashier|queue|bill|pos)\b|^(?:โต๊ะ|วันที่|เวลา|โทร|เลขที่|พนักงาน|เลขประจำตัว|คิว)/i;
const moneyToken = /^(?:\d{1,3}(?:,\d{3})+|\d+)(?:[.,]\d{2})?$/;
function amountOf(value: string) {
  if (!moneyToken.test(value)) return;
  return Number(value.replace(/,(\d{2})$/, ".$1").replaceAll(",", ""));
}
function clean(line: string) {
  return line
    .replace(currency, " ")
    .replace(/^[|.\s]+|[|\s]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function receiptChecks(raw: string) {
  const text = raw.split("\n").map(clean).join("\n");
  const value = text.match(
    /^(?:sub\s*total|รวมเงิน|ยอดรวม|รวมราคา) *[:：]? *([\d.,]+)$/im,
  )?.[1];
  const subtotal = value ? amountOf(value) : undefined;
  const units = text.match(
    /^(?:[il|]?tems?|จำนวน|จํานวน|รวมจำนวน) *[:：]? *(\d+)(?: *รายการ| *ชิ้น)?$/im,
  );
  return {
    subtotal: subtotal === undefined ? undefined : Math.round(subtotal * 100),
    units: units ? Number(units[1]) : undefined,
  };
}

type Row = { qty: number; name: string; amount: string; explicit: boolean };
function itemRow(line: string): Row | undefined {
  const fields = line.replace(/(\d[.,]\d{2}) [ก-ฮ]$/, "$1").split(" ");
  const amount = amountOf(fields.pop() ?? "");
  if (!amount || amount > 9999999 || /[:：]\s*\d+$/.test(line)) return;
  let name = fields.join(" ");
  let qty = 1,
    explicit = false;
  const prefix = name.match(/^([1-9]\d{0,2})(?:\s*[x×]\s*|\s+)(.+)$/i);
  const suffix = name.match(/^(.+?)\s+(?:[x×]\s*(\d{1,3})|(\d{1,3})\s*[x×])$/i);
  if (prefix) {
    qty = Number(prefix[1]);
    name = prefix[2];
    explicit = true;
  } else if (suffix) {
    qty = Number(suffix[2] ?? suffix[3]);
    name = suffix[1];
    explicit = true;
  }
  // Only remove a unit price when multiplication confirms the column layout.
  const parts = name.split(" ");
  const unit = amountOf(parts.at(-1) ?? "");
  if (unit && parts.length >= 2) {
    const count = explicit ? qty : Number(parts.at(-2));
    if (
      Number.isInteger(count) &&
      count > 0 &&
      count < 1000 &&
      Math.round(unit * 100) * count === Math.round(amount * 100)
    ) {
      name = parts.slice(0, explicit ? -1 : -2).join(" ");
      qty = count;
      explicit = true;
    }
  }
  if (
    !qty ||
    !/[\p{L}]/u.test(name) ||
    metadata.test(name) ||
    summary.test(name)
  )
    return;
  return { name, qty, explicit, amount: amount.toFixed(2) };
}

export function receiptRows(raw: string) {
  const rows: Row[] = [];
  for (const rawLine of raw.split("\n")) {
    const line = clean(rawLine);
    if (!line || metadata.test(line)) continue;
    if (summary.test(line) || /^(?:จำนวน|จํานวน)$/.test(line)) {
      if (rows.length) break;
      continue;
    }
    const row = itemRow(line);
    if (row) rows.push(row);
    else if (rows.length) {
      const option = line.replace(/^[1Il][x×]\s*/i, "");
      if (/^[ก-๙]{2,24}$/.test(option))
        rows[rows.length - 1].name += " " + option;
    }
  }
  return rows;
}
export function columnRows(raw: string) {
  return receiptRows(raw).filter((row) => row.explicit);
}
export function tableResult(raw: string): ScanResult {
  const rows = receiptRows(raw);
  return {
    ...receiptChecks(raw),
    text: rows
      .map(
        ({ qty, name, amount, explicit }) =>
          (explicit ? qty + "x " : "") + name + " " + amount,
      )
      .join("\n"),
  };
}
