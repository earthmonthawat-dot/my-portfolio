import { tableResult, receiptChecks } from "./columns.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { calculate, empty, parseReceipt } from "./bill.ts";
const people = [1, 2, 3].map((id) => ({ id, name: String(id) }));
const item = { id: 1, name: "ข้าว", price: 100, personIds: [1, 2, 3] };
const bill = { ...empty, people, items: [item] };
test("legacy items split to exact satang", () => {
  const result = calculate(bill);
  assert.deepEqual(
    result.shares.map((s) => s.amount),
    [3333, 3334, 3333],
  );
});
test("quantity, discount, service and VAT respect selected diners", () => {
  for (const adjustment of [
    { discount: "20" },
    { discount: "10", percent: true },
  ]) {
    const result = calculate({
      ...bill,
      ...adjustment,
      service: "10",
      vat: "7",
      items: [{ ...item, quantity: 2, personIds: [1, 2] }],
    });
    assert.equal(result.total, 21186);
    assert.deepEqual(
      result.shares.map((s) => s.amount),
      [10593, 10593, 0],
    );
  }
});
test("reject missing diners and invalid fees", () => {
  for (const patch of [
    { items: [{ ...item, personIds: [] }] },
    { discount: "101" },
    { service: "-1" },
    { vat: "x" },
  ])
    assert.ok(calculate({ ...bill, ...patch }).error);
});
test("receipt preview skips totals and service lines", () => {
  assert.deepEqual(parseReceipt("ข้าว 120.50\nService 12\nTotal 132.50"), [
    { name: "ข้าว", price: 120.5 },
  ]);
});
test("quantity prefixes specify the line total, not the unit price", () => {
  const rows = parseReceipt("3x น้ำแข็ง 138.00\n1x ข้าว 60.00\nรวมทั้งสิ้น 198.00");
  assert.deepEqual(rows, [
    { name: "น้ำแข็ง", price: 46, quantity: 3 },
    { name: "ข้าว", price: 60, quantity: 1 },
  ]);
});

test("POS quantity columns stay separate from the name and the line amount", () => {
  const scan = tableResult(`Table: 13
Guests: 1
3   Set A 5      1,410.00
| 4   Tower      2,340.00 |
8   Ice       312.00
Items: 15
Subtotal: 4,062.00
Total: 4,062.00`);
  const rows = parseReceipt(scan.text);
  assert.equal(scan.units, 15);
  assert.equal(scan.subtotal, 406200);
  assert.deepEqual(rows, [
    { name: "Set A 5", price: 470, quantity: 3 },
    { name: "Tower", price: 585, quantity: 4 },
    { name: "Ice", price: 39, quantity: 8 },
  ]);
});
test("unpriced modifiers belong to the preceding meal, even with repeated prices", () => {
  const scan = tableResult(
    "1 ข้าว 99.00\nหมู\n1x ไข่ต้ม\n1 น้ำผลไม้ 99.00\nSubtotal 198.00",
  );
  assert.deepEqual(
    parseReceipt(scan.text).map((r) => r.name),
    ["ข้าว หมู ไข่ต้ม", "น้ำผลไม้"],
  );
});
test("do not count totals after tax as item subtotals", () => {
  assert.equal(receiptChecks("Total: 599.00").subtotal, undefined);
  assert.equal(receiptChecks("Subtotal 500.00\nTotal 535.00").subtotal, 50000);
});
test("unknown names, suffix quantities, unit prices and integer prices", () => {
  const result = tableResult(`Table: 47
Guests: 4
CloudBlend7 x2 150
2 ขนมปัง 45.00 90.00
ชาอู่หลง 3 30 90
2× น้ำส้ม ฿120
Cookie 60 บาท
Subtotal: 510
VAT 35.70
Total 545.70`);
  assert.equal(result.subtotal, 51000);
  assert.deepEqual(
    parseReceipt(result.text).map((r) => [r.name, r.quantity ?? 1, r.price]),
    [
      ["CloudBlend7", 2, 75],
      ["ขนมปัง", 2, 45],
      ["ชาอู่หลง", 3, 30],
      ["น้ำส้ม", 2, 60],
      ["Cookie", 1, 60],
    ],
  );
});
test("preserve product numbers when multiplication does not identify a unit price", () => {
  assert.equal(tableResult("2 Box 12 500.00").text, "2x Box 12 500.00");
});
