"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Plus,
  History,
  Users,
  ReceiptText,
  Utensils,
  ScanLine,
  X,
  Trash2,
  Pencil,
  Check,
  QrCode,
  Share2,
  Copy,
  Bookmark,
  SlidersHorizontal,
  ChevronRight,
  Store,
  ArrowRight,
} from "lucide-react";
import QRCode from "qrcode";
import generatePayload from "promptpay-qr";
import type { AppThemeMode } from "@/theme/theme";
import {
  calculate,
  cost,
  empty,
  money,
  parseReceipt,
  valid,
  type Bill,
  type RecordBill,
  type Item,
  type Person,
} from "./bill";
import s from "./bill.module.css";
import { useAccount } from "@/components/atoms/VisitorGate";
import { accountRequest } from "@/lib/session";
import BillImage from "./BillImage";
import type { ScanResult } from "./columns";

const blank = { id: 0, name: "", price: "", qty: "1" };
const colors = ["#24736c", "#855898", "#ad543c", "#3d699a", "#86651a"];
const uid = () => crypto.getRandomValues(new Uint32Array(1))[0] || 1;
type Panel = "แชร์บิล" | "ประวัติบิล" | "สรุปยอด" | "QR พร้อมเพย์" | "สแกนใบเสร็จ";
function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback;
  } catch {
    return fallback;
  }
}
function avatar(p: Person) {
  return (
    <span
      className={s.avatar}
      style={{ background: colors[p.id % colors.length] }}
    >
      {p.name.slice(0, 1).toUpperCase()}
    </span>
  );
}
export default function BillSplitterModule({ mode }: { mode: AppThemeMode }) {
  const { user } = useAccount();
  const canDeleteHistory = user?.admin === true;
  const draftKey = "bill-splitter-draft:" + user?.id;
  const [friends, setFriends] = useState<string[]>([]);
  const [legacy, setLegacy] = useState<RecordBill[]>([]);
  const [saving, setSaving] = useState(false);
  const [bill, set] = useState(empty),
    [history, setHistory] = useState<RecordBill[]>([]);
  const [ready, setReady] = useState(false),
    [storageError, storageWarning] = useState(false);
  const [names, nameInput] = useState(""),
    [draft, setDraft] = useState(blank),
    [edit, setEdit] = useState(blank);
  const [notice, notify] = useState(""),
    [panel, open] = useState<Panel | null>(null);
  const [payer, pick] = useState(0),
    [account, setAccount] = useState("");
  const [checks, setChecks] = useState<Omit<ScanResult, "text">>({});
  const [scan, setScan] = useState(""),
    [busy, loading] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    input = useRef<HTMLInputElement>(null);
  const { people, items, restaurant, host, paid } = bill;
  const { total, roundedTotal, shares, error, subtotal, discount, service, vat } =
    calculate(bill);
  const recipient = people.find((p) => p.id === host);
  const selected = shares.find((p) => p.id === payer);
  const canSave = !!items.length && !error;
  const amount = error ? "—" : money(total);
  const roundingNote = !error && roundedTotal > total
    ? `รวมยอดรายคนหลังปัดขึ้น ${money(roundedTotal)} (เพิ่ม ${money(roundedTotal - total)})`
    : "";
  const update = (patch: Partial<Bill>) => {
    if (patch.host !== undefined && patch.host !== host) setAccount("");
    set({ ...bill, paid: [], ...patch });
  };
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      if (canDeleteHistory) {
        const old = read<RecordBill[]>("bill-splitter-history", []);
        if (Array.isArray(old)) setLegacy(old);
      }
      set({ ...empty, ...read(draftKey, empty) });
      setReady(true);
    });
    accountRequest({ action: "list" })
      .then((data) => {
        if (active) {
          setHistory(data.history);
          setFriends(data.friends);
        }
      })
      .catch(() => {
        if (active) storageWarning(true);
      });
    return () => {
      active = false;
    };
  }, [draftKey, canDeleteHistory]);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify(bill));
    } catch {
      queueMicrotask(() => storageWarning(true));
    }
  }, [bill, ready, draftKey]);
  useEffect(() => {
    if (panel) {
      dialog.current?.scrollTo(0, 0);
      if (!dialog.current?.open) dialog.current?.showModal();
    } else dialog.current?.close();
  }, [panel]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => notify(""), 3200);
    return () => clearTimeout(t);
  }, [notice]);
  const number = account.replace(/[ -]/g, "");
  const validAccount = /^(0[689]\d{8}|\d{13}|\d{15})$/.test(number);
  useEffect(() => {
    if (
      !canvas.current ||
      !validAccount ||
      !selected?.amount ||
      panel !== "QR พร้อมเพย์"
    )
      return;
    try {
      const payload = generatePayload(number, {
        amount: selected.amount / 100,
      });
      QRCode.toCanvas(canvas.current, payload, { width: 232, margin: 4 }).catch(
        () => notify("สร้าง QR ไม่สำเร็จ"),
      );
    } catch {
      queueMicrotask(() => notify("ตรวจสอบเลขพร้อมเพย์"));
    }
  }, [number, validAccount, selected?.amount, panel]);
  async function deleteHistory(id: number) {
    if (!canDeleteHistory || !confirm("ลบบิลนี้จากประวัติ?")) return;
    try {
      await accountRequest({ action: "delete", id });
      setHistory((current) => current.filter((r) => r.id !== id));
    } catch {
      notify("ลบไม่สำเร็จ");
    }
  }
  async function importLegacy() {
    if (!canDeleteHistory || !confirm("นำบิลเดิมในเบราว์เซอร์นี้เข้าบัญชีของคุณ?"))
      return;
    setSaving(true);
    try {
      for (const b of legacy)
        await accountRequest({ action: "save", bill: { ...empty, ...b } });
      setHistory((await accountRequest({ action: "list" })).history);
      setLegacy([]);
      notify("นำเข้าแล้ว เก็บต้นฉบับไว้ในเครื่อง");
    } catch {
      notify("นำเข้าไม่ครบ กรุณาลองอีกครั้ง");
    } finally {
      setSaving(false);
    }
  }
  function restore(b: Bill) {
    if (
      (items.length || restaurant || people.length) &&
      !confirm("แทนที่บิลที่กำลังกรอกอยู่?")
    )
      return;
    set(b);
    setDraft(blank);
    setEdit(blank);
    nameInput("");
    setAccount("");
    open(null);
  }
  async function save() {
    if (!restaurant.trim()) {
      notify("ใส่ชื่อร้านก่อนบันทึก");
      open(null);
      input.current?.focus();
      return;
    }
    if (saving) return;
    setSaving(true);
    const record = { ...bill, id: uid(), createdAt: new Date().toISOString() };
    try {
      await accountRequest({ action: "save", bill: record });
      setHistory((current) => [record, ...current]);
      notify("บันทึกบิลแล้ว");
    } catch {
      notify("บันทึกไม่สำเร็จ กรุณาตรวจสอบบัญชี");
    } finally {
      setSaving(false);
    }
  }
  function addPeople(list: string[]) {
    const unique = [...new Set(list.map((v) => v.trim()).filter(Boolean))];
    const fresh = unique.filter((n) => !people.some((p) => p.name === n));
    if (!fresh.length)
      return notify(unique.length ? "มีชื่อนี้ในบิลแล้ว" : "กรอกชื่อเพื่อน");
    const next = [...people, ...fresh.map((name) => ({ name, id: uid() }))];
    update({
      people: next,
      items: items.map((i) =>
        i.personIds.length === people.length
          ? { ...i, personIds: next.map((p) => p.id) }
          : i,
      ),
    });
    nameInput("");
  }
  function remove(p: Person) {
    if (
      items.some((i) => i.personIds.includes(p.id) && i.personIds.length === 1)
    )
      return notify("เปลี่ยนคนหารรายการที่ " + p.name + " จ่ายคนเดียวก่อน");
    update({
      people: people.filter((a) => a.id !== p.id),
      host: host === p.id ? 0 : host,
      items: items.map((i) => ({
        ...i,
        personIds: i.personIds.filter((id) => id !== p.id),
      })),
    });
  }
  function assign(item: Item, ids: number[]) {
    if (!ids.length) return notify("เลือกคนหารอย่างน้อย 1 คน");
    update({
      items: items.map((i) =>
        i.id === item.id ? { ...i, personIds: ids } : i,
      ),
    });
  }
  function submit(edit: typeof blank) {
    if (!people.length) return notify("เพิ่มคนก่อนเพิ่มรายการ");
    if (
      !edit.name.trim() ||
      !valid(edit.price) ||
      Number(edit.price) <= 0 ||
      !/^\d{1,3}$/.test(edit.qty) ||
      !Number(edit.qty)
    )
      return notify("กรอกชื่อ ราคาเป็นบวก และจำนวน 1–999");
    const fields = {
      name: edit.name.trim(),
      price: Number(edit.price),
      quantity: Number(edit.qty),
    };
    update({
      items: edit.id
        ? items.map((i) => (i.id === edit.id ? { ...i, ...fields } : i))
        : [
            ...items,
            { ...fields, id: uid(), personIds: people.map((p) => p.id) },
          ],
    });
    if (edit.id) setEdit(blank);
    else setDraft(blank);
  }
  function itemForm(edit: typeof blank, editor: (value: typeof blank) => void) {
    return (
      <form
        className={s.form}
        aria-label={edit.id ? "แก้ไขรายการ" : "เพิ่มรายการ"}
        onKeyDown={(e) => {
          if (edit.id && e.key === "Escape") setEdit(blank);
        }}
        onSubmit={(e) => {
          e.preventDefault();
          submit(edit);
        }}
      >
        <label>
          ชื่อรายการ
          <input
            autoFocus={!!edit.id}
            placeholder="เช่น ข้าวผัด"
            value={edit.name}
            onChange={(e) => editor({ ...edit, name: e.target.value })}
          />
        </label>
        <label>
          ราคาต่อหน่วย
          <input
            inputMode="decimal"
            placeholder="฿ 0.00"
            value={edit.price}
            onChange={(e) => editor({ ...edit, price: e.target.value })}
          />
        </label>
        <label>
          จำนวน
          <input
            inputMode="numeric"
            value={edit.qty}
            onChange={(e) => editor({ ...edit, qty: e.target.value })}
          />
        </label>
        <button className={s.primary}>
          {edit.id ? <Check /> : <Plus />}
          {edit.id ? "บันทึกการแก้ไข" : "เพิ่มรายการ"}
        </button>
        {edit.id !== 0 && (
          <button type="button" onClick={() => setEdit(blank)}>
            ยกเลิกการแก้ไข
          </button>
        )}
      </form>
    );
  }
  async function copyBill() {
    const text = [
      restaurant || "สรุปบิล",
      ...items.map(
        (i) => i.name + " × " + (i.quantity ?? 1) + "  " + money(cost(i)),
      ),
      "ส่วนลด " +
        money(discount) +
        " • บริการ " +
        money(service) +
        " • VAT " +
        money(vat),
      "ยอดรวมสุทธิ " + amount,
      ...(roundingNote ? [roundingNote] : []),
      recipient ? "โอนให้ " + recipient.name : "ยอดรายคน",
      ...shares.map(
        (p) =>
          p.name +
          "  " +
          money(p.amount) +
          (p.id === host
            ? " (ออกก่อน)"
            : paid.includes(p.id)
              ? " ✓ จ่ายแล้ว"
              : ""),
      ),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      notify("คัดลอกแล้ว พร้อมวางใน LINE");
    } catch {
      notify("คัดลอกไม่ได้ กรุณาตรวจสิทธิ์เบราว์เซอร์");
    }
  }
  async function recognize(file: File) {
    loading(true);
    setChecks({});
    setScan("");
    try {
      const { createWorker, PSM } = await import("tesseract.js");
      const worker = await createWorker(["tha", "eng"]);
      try {
        const { prepare, readReceipt } = await import("./receipt");
        const source = await prepare(file);
        await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
        const { text, ...expected } = await readReceipt(worker, source);
        setChecks(expected);
        setScan(text);
        if (!text.trim()) notify("อ่านไม่พบข้อความ ลองใช้ภาพที่ชัดขึ้น");
      } finally {
        await worker.terminate();
      }
    } catch {
      notify("อ่านภาพไม่สำเร็จ ลองกรอกรายการเอง");
    } finally {
      loading(false);
    }
  }
  const scanned = parseReceipt(scan);
  const scanTotal = scanned.reduce(
    (sum, r) => sum + Math.round(r.price * 100) * (r.quantity ?? 1),
    0,
  );
  const units = scanned.reduce((sum, r) => sum + (r.quantity ?? 1), 0);
  const mismatch =
    (checks.subtotal !== undefined && scanTotal !== checks.subtotal) ||
    (checks.units !== undefined && units !== checks.units);
  const summary = (
    <div className={s.summary}>
      <div className={s.ticket}>
        <div className={s.between}>
          <b>ยอดรวมสุทธิ</b>
          <ReceiptText />
        </div>
        <strong>{amount}</strong>
        <span>
          {people.length} คน · {items.length} รายการ
        </span>
      </div>
      {!!items.length && !error && (
        <div className={s.breakdown}>
          {[
            ["ค่าอาหารและเครื่องดื่ม", money(subtotal)],
            ["ส่วนลด", "−" + money(discount)],
            ["ค่าบริการ", money(service)],
            ["VAT", money(vat)],
          ].map(([label, v]) => (
            <div className={s.between} key={label}>
              {label}
              <b>{v}</b>
            </div>
          ))}
        </div>
      )}
      <label>
        คนที่ออกเงินก่อน
        <select
          value={host}
          onChange={(e) => update({ host: Number(e.target.value) })}
        >
          <option value={0}>ยังไม่ระบุ</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <h3>ยอดรายคน</h3>
      {roundingNote && <p>{roundingNote}</p>}
      {!shares.length && <p>เพิ่มเพื่อนและรายการเพื่อดูยอดที่ต้องจ่าย</p>}
      {shares.map((p) => (
        <div className={s.between} key={p.id}>
          <div className={s.row}>
            {avatar(p)}
            <div>
              {p.name}
              <small>
                {p.id === host
                  ? "ออกเงินก่อน"
                  : paid.includes(p.id)
                    ? "จ่ายแล้ว"
                    : recipient
                      ? "โอนให้ " + recipient.name
                      : ""}
              </small>
            </div>
          </div>
          <b>{error ? "—" : money(p.amount)}</b>
          {p.id !== host && p.amount > 0 && (
            <div className={s.row}>
              <button
                aria-label={"จ่ายแล้ว " + p.name}
                aria-pressed={paid.includes(p.id)}
                onClick={() =>
                  set({
                    ...bill,
                    paid: paid.includes(p.id)
                      ? paid.filter((id) => id !== p.id)
                      : [...paid, p.id],
                  })
                }
              >
                <Check />
              </button>
              <button
                aria-label={"QR " + p.name}
                onClick={() => {
                  pick(p.id);
                  open("QR พร้อมเพย์");
                }}
              >
                <QrCode />
              </button>
            </div>
          )}
        </div>
      ))}
      {recipient && canSave && (
        <p>
          {recipient.name} รอรับ{" "}
          {money(
            shares.reduce(
              (a, p) =>
                a + (p.id === host || paid.includes(p.id) ? 0 : p.amount),
              0,
            ),
          )}
        </p>
      )}
      <button
        disabled={!canSave || saving}
        className={s.primary}
        onClick={save}
      >
        <Bookmark />
        บันทึกบิล
      </button>
      <div className={s.actions}>
        <button disabled={!canSave} onClick={() => copyBill()}>
          <Copy />
          คัดลอก
        </button>
        <button disabled={!canSave} onClick={() => open("แชร์บิล")}>
          <Share2 />
          แชร์บิล
        </button>
      </div>
    </div>
  );
  return (
    <div className={s.app} data-mode={mode}>
      <header className={s.between}>
        <h1>
          <ReceiptText />
          หารบิล
        </h1>
        <div className={s.row}>
          <button onClick={() => open("ประวัติบิล")}>
            <History />
            ประวัติ
          </button>
          <button onClick={() => restore(empty)}>
            <Plus />
            บิลใหม่
          </button>
        </div>
      </header>
      {storageError && (
        <p role="alert">โหลดประวัติหรือบันทึกร่างไม่ได้ โปรดตรวจสอบบัญชีและพื้นที่จัดเก็บ</p>
      )}
      <div className={s.layout}>
        <section className={s.card}>
          <div className={s.shop}>
            <Store />
            <input
              ref={input}
              placeholder="ชื่อร้าน / รอบบิล"
              aria-label="ชื่อร้าน"
              value={restaurant}
              onChange={(e) => set({ ...bill, restaurant: e.target.value })}
            />
          </div>
          <div className={s.block}>
            <h2>
              <Users />
              คนในบิล <small>{people.length} คน</small>
            </h2>
            <div className={s.wrap}>
              <AnimatePresence>
                {people.map((p) => (
                  <motion.button
                    key={p.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    aria-label={"ลบ " + p.name}
                    onClick={() => remove(p)}
                  >
                    {avatar(p)}
                    {p.name}
                    <X />
                  </motion.button>
                ))}
              </AnimatePresence>
            </div>
            <form
              className={s.add}
              onSubmit={(e) => {
                e.preventDefault();
                addPeople(names.split(/[,\n]/));
              }}
            >
              <input
                aria-label="ชื่อเพื่อน"
                placeholder="ชื่อเพื่อน เช่น พลอย, นัท"
                value={names}
                onChange={(e) => nameInput(e.target.value)}
              />
              <button className={s.primary}>
                <Plus />
                เพิ่มคน
              </button>
            </form>
            <div className={s.wrap}>
              {friends.length > 0 && (
                <button onClick={() => addPeople(friends)}>
                  ใช้กลุ่มเพื่อนที่บันทึกไว้
                </button>
              )}
              {people.length > 0 && (
                <button
                  onClick={async () => {
                    const names = people.map((p) => p.name);
                    try {
                      await accountRequest({ action: "friends", names });
                      setFriends(names);
                      notify("บันทึกกลุ่มแล้ว");
                    } catch {
                      notify("บันทึกกลุ่มไม่สำเร็จ");
                    }
                  }}
                >
                  บันทึกกลุ่มเพื่อน
                </button>
              )}
            </div>
            {history.length > 0 && (
              <button
                className={s.link}
                onClick={() => addPeople(history[0].people.map((p) => p.name))}
              >
                + ใช้รายชื่อจากบิลล่าสุด
              </button>
            )}
          </div>
          <div className={s.block}>
            <div className={s.between}>
              <h2>
                <Utensils />
                รายการอาหาร
              </h2>
              <button className={s.link} onClick={() => open("สแกนใบเสร็จ")}>
                <ScanLine />
                สแกนบิล
              </button>
            </div>
            {itemForm(draft, setDraft)}
            {!items.length && (
              <p>รายการใหม่จะหารทุกคน เลือกเฉพาะคนได้หลังเพิ่มรายการ</p>
            )}
            <AnimatePresence>
              {items.map((i) => (
                <motion.article
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  key={i.id}
                >
                  {edit.id === i.id ? (
                    itemForm(edit, setEdit)
                  ) : (
                    <div className={s.between}>
                      <b>
                        {i.name} × {i.quantity ?? 1}
                      </b>
                      <b>{money(cost(i))}</b>
                      <div className={s.row}>
                        <button
                          aria-label={"แก้ไข " + i.name}
                          onClick={() => {
                            setEdit({
                              id: i.id,
                              name: i.name,
                              price: String(i.price),
                              qty: String(i.quantity ?? 1),
                            });
                          }}
                        >
                          <Pencil />
                        </button>
                        <button
                          aria-label={"ลบ " + i.name}
                          onClick={() => {
                            update({
                              items: items.filter((a) => a.id !== i.id),
                            });
                          }}
                        >
                          <Trash2 />
                        </button>
                      </div>
                    </div>
                  )}
                  <div className={s.wrap}>
                    <button
                      aria-pressed={i.personIds.length === people.length}
                      onClick={() =>
                        assign(
                          i,
                          people.map((p) => p.id),
                        )
                      }
                    >
                      ทุกคน
                    </button>
                    {people.map((p) => {
                      const on = i.personIds.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          aria-pressed={on}
                          onClick={() =>
                            assign(
                              i,
                              on
                                ? i.personIds.filter((id) => id !== p.id)
                                : [...i.personIds, p.id],
                            )
                          }
                        >
                          {on && <Check />}
                          {p.name}
                        </button>
                      );
                    })}
                  </div>
                  <small>
                    {i.personIds.length
                      ? "เฉลี่ยคนละ " +
                        money(Math.round(cost(i) / i.personIds.length))
                      : "เลือกคนหาร"}
                  </small>
                </motion.article>
              ))}
            </AnimatePresence>
          </div>
          <details>
            <summary>
              <SlidersHorizontal />
              ส่วนลด ค่าบริการ และ VAT
              <ChevronRight />
            </summary>
            <div className={s.fees}>
              <label>
                ส่วนลด
                <input
                  inputMode="decimal"
                  placeholder="0"
                  value={bill.discount}
                  onChange={(e) => update({ discount: e.target.value })}
                />
              </label>
              <label>
                หน่วย
                <select
                  value={+bill.percent}
                  onChange={(e) => update({ percent: e.target.value === "1" })}
                >
                  <option value="0">บาท</option>
                  <option value="1">%</option>
                </select>
              </label>
              {(["service", "vat"] as const).map((k) => (
                <label key={k}>
                  {k === "vat" ? "VAT (%)" : "ค่าบริการ (%)"}
                  <input
                    inputMode="decimal"
                    placeholder="0"
                    value={bill[k]}
                    onChange={(e) => update({ [k]: e.target.value })}
                  />
                </label>
              ))}
            </div>
            <p>
              หักส่วนลดก่อนคิดค่าบริการ แล้วคิด VAT จากยอดรวมค่าบริการ แบ่งตามสัดส่วนค่าอาหาร
            </p>
          </details>
          {error && <p role="alert">{error}</p>}
        </section>
        <aside className={s.card}>{summary}</aside>
      </div>
      <footer className={s.bar}>
        <div>
          <small>ยอดรวมสุทธิ</small>
          <b>{amount}</b>
        </div>
        <button className={s.primary} onClick={() => open("สรุปยอด")}>
          ดูสรุปยอด
          <ArrowRight />
        </button>
      </footer>
      <dialog
        ref={dialog}
        aria-label={panel ?? ""}
        onCancel={() => open(null)}
        className={panel === "ประวัติบิล" ? s.drawer : ""}
      >
        <div className={s.between}>
          <h2>{panel}</h2>
          <button aria-label="ปิด" onClick={() => open(null)}>
            <X />
          </button>
        </div>
        {panel === "สรุปยอด" && summary}
        {panel === "ประวัติบิล" && (
          <>
            <p>{history.length} บิลในบัญชีนี้</p>
            {canDeleteHistory && legacy.length > 0 && (
              <button disabled={saving} onClick={importLegacy}>
                นำเข้าบิลเดิมจากเครื่องนี้ ({legacy.length})
              </button>
            )}
            {history.map((r) => (
              <article key={r.id}>
                <b>
                  {r.restaurant} · {money(calculate(r).total)}
                </b>
                <small>
                  {new Date(r.createdAt).toLocaleDateString("th-TH")} ·{" "}
                  {r.people.map((p) => p.name).join(", ")}
                </small>
                <p>{r.items.map((i) => i.name).join(" · ")}</p>
                <div className={s.wrap}>
                  <button onClick={() => restore(r)}>เปิดบิล</button>
                  <button
                    onClick={() => {
                      addPeople(r.people.map((p) => p.name));
                      open(null);
                    }}
                  >
                    ใช้รายชื่อ
                  </button>
                  {canDeleteHistory && (
                    <button
                      aria-label={"ลบบิล " + r.restaurant}
                      onClick={() => deleteHistory(r.id)}
                    >
                      <Trash2 />
                    </button>
                  )}
                </div>
              </article>
            ))}
          </>
        )}
        {panel === "แชร์บิล" && (
          <div className={s.summary}>
            <label>
              พร้อมเพย์ผู้รับ{recipient ? " · " + recipient.name : ""}
              <input
                inputMode="numeric"
                placeholder="เบอร์โทรหรือเลขพร้อมเพย์"
                value={account}
                onChange={(e) => setAccount(e.target.value)}
              />
            </label>
            {number && !validAccount ? (
              <p role="alert">กรอกเบอร์มือถือ 10 หลัก หรือเลขพร้อมเพย์ 13 / 15 หลัก</p>
            ) : (
              <>
                <p>
                  {number
                    ? "QR นี้ไม่ระบุยอด ให้แต่ละคนกรอกยอดของตัวเอง ตรวจสอบผู้รับก่อนแชร์ เพราะ QR มีเลขพร้อมเพย์เต็ม"
                    : "กรอกพร้อมเพย์เพื่อใส่ QR ในภาพ หรือเว้นว่างเพื่อแชร์เฉพาะยอด"}
                </p>
                <BillImage key={number} bill={bill} number={number} />
              </>
            )}
            <button onClick={() => open("สรุปยอด")}>กลับไปสรุปยอด</button>
          </div>
        )}
        {panel === "QR พร้อมเพย์" && selected && (
          <div className={s.summary}>
            <h3>
              {selected.name} โอน {money(selected.amount)}{" "}
              {recipient && "ให้ " + recipient.name}
            </h3>
            <input
              placeholder="เบอร์โทร / เลขพร้อมเพย์ผู้รับ"
              aria-label="พร้อมเพย์"
              inputMode="numeric"
              value={account}
              onChange={(e) => setAccount(e.target.value)}
            />
            {validAccount ? (
              <canvas ref={canvas} aria-label="QR โอนเงิน" />
            ) : (
              <p>กรอกเบอร์มือถือ 10 หลัก หรือเลขพร้อมเพย์ 13 / 15 หลัก</p>
            )}
            <p>ตรวจสอบชื่อผู้รับและยอดในแอปธนาคารก่อนโอน</p>
            <button onClick={() => open("สรุปยอด")}>กลับไปสรุปยอด</button>
          </div>
        )}
        {panel === "สแกนใบเสร็จ" && (
          <div className={s.summary}>
            <p>
              รองรับ HEIC, JPG และ PNG อ่านในเครื่อง ครั้งแรกต้องโหลดโมเดลภาษา ตรวจชื่อ
              จำนวน และยอดรวมแต่ละบรรทัด เช่น 3x น้ำแข็ง 138.00
            </p>
            <input
              type="file"
              accept="image/*,.heic,.heif"
              disabled={busy}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) recognize(f);
              }}
            />
            {busy && <p role="status">กำลังอ่านใบเสร็จ…</p>}
            <textarea
              rows={9}
              disabled={busy}
              aria-label="แก้ไขข้อความจากบิล"
              placeholder="หนึ่งรายการต่อบรรทัด เช่น ข้าวผัด 80"
              value={scan}
              onChange={(e) => setScan(e.target.value)}
            />
            {scan && (
              <div aria-live="polite">
                <b>
                  {scanned.length} รายการ · {units} หน่วย · {money(scanTotal)}
                </b>
                {checks.subtotal !== undefined && (
                  <p>ยอดก่อนปรับจากใบเสร็จ {money(checks.subtotal)}</p>
                )}
                {checks.units !== undefined && (
                  <p>จำนวนที่อ่านได้จากใบเสร็จ {checks.units} หน่วย</p>
                )}
                {checks.review?.some((name) => scan.includes(name)) && (
                  <p role="status">
                    โปรดตรวจชื่อและรายละเอียดที่อ่านไม่ชัดอีกครั้ง —{" "}
                    {checks.review
                      .filter((name) => scan.includes(name))
                      .join(" · ")}
                  </p>
                )}
                {mismatch && (
                  <p role="alert">
                    ผลรวมไม่ตรงกับใบเสร็จ โปรดตรวจจำนวนและราคาในช่องด้านบนก่อนเพิ่ม
                  </p>
                )}
              </div>
            )}
            {scanned.map((r, i) => (
              <p key={i}>
                {r.name} × {r.quantity ?? 1} ·{" "}
                {money(Math.round(r.price * 100) * (r.quantity ?? 1))}
              </p>
            ))}
            <button
              className={s.primary}
              disabled={!scanned.length || busy}
              onClick={() => {
                if (!people.length) return notify("เพิ่มคนก่อนเพิ่มรายการ");
                if (
                  mismatch &&
                  !confirm(
                    "จำนวนหรือยอดไม่ตรงกับใบเสร็จ ต้องการเพิ่มตามข้อมูลที่แก้ไขไว้หรือไม่?",
                  )
                )
                  return;
                update({
                  items: [
                    ...items,
                    ...scanned.map((r) => ({
                      ...r,
                      id: uid(),
                      personIds: people.map((p) => p.id),
                    })),
                  ],
                });
                setScan("");
                setChecks({});
                open(null);
              }}
            >
              เพิ่ม {scanned.length} รายการ · {money(scanTotal)}
            </button>
          </div>
        )}
        {notice && panel && (
          <div className={s.toast} role="status">
            {notice}
          </div>
        )}
      </dialog>
      {notice && !panel && (
        <div className={s.toast} role="status">
          {notice}
        </div>
      )}
    </div>
  );
}
