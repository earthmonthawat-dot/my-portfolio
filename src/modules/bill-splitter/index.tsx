"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import QRCode from "qrcode";
import generatePayload from "promptpay-qr";
import {
  Add,
  AttachMoney,
  DeleteOutlined,
  Groups,
  LocalCafe,
  QrCode2,
  ReceiptLong,
} from "@mui/icons-material";
import {
  Box,
  Button,
  Chip,
  Divider,
  IconButton,
  MenuItem,
  Paper,
  Select,
  TextField,
  Typography,
} from "@mui/material";
import { getThemeColors, type AppThemeMode } from "@/theme/theme";

type Person = { id: number; name: string };
type BillItem = { id: number; name: string; price: number; personIds: number[] };
type BillRecord = {
  id: number;
  restaurant: string;
  people: Person[];
  items: BillItem[];
  createdAt: string;
};
type FlexStackProps = {
  children: ReactNode;
  spacing?: number;
  direction?: "row" | "column" | { xs?: "row" | "column"; sm?: "row" | "column" };
  alignItems?: string;
  justifyContent?: string;
  flexWrap?: "wrap" | "nowrap";
  gap?: number;
  sx?: Record<string, unknown>;
};

const FlexStack = ({ children, spacing, direction = "column", alignItems, justifyContent, flexWrap, gap, sx }: FlexStackProps) => (
  <Box sx={{ display: "flex", flexDirection: direction, alignItems, justifyContent, flexWrap, gap: gap ?? spacing, ...sx }}>
    {children}
  </Box>
);

const initialPeople: Person[] = [
//   { id: 1, name: "Earth" },
//   { id: 2, name: "Boat" },
//   { id: 3, name: "Aris" },
];
const initialItems: BillItem[] = [
//   { id: 1, name: "ข้าวผัดกุ้ง", price: 120, personIds: [1, 2, 3] },
//   { id: 2, name: "เครื่องดื่มรวม", price: 240, personIds: [1, 2, 3] },
];

const money = (value: number) => `${value.toLocaleString("th-TH", { minimumFractionDigits: 2 })} บาท`;

export default function BillSplitterModule({ mode }: { mode: AppThemeMode }) {
  const palette = getThemeColors(mode);
  const isDark = mode === "dark";
  const panelBackground = isDark ? "rgba(17,24,39,.72)" : "rgba(255,255,255,.82)";
  const softPanelBackground = isDark ? "rgba(255,255,255,.025)" : "rgba(15, 23, 42, 0.03)";
  const accentPanelBackground = isDark ? "rgba(245,158,11,.07)" : "rgba(245, 158, 11, 0.08)";
  const summaryBackground = isDark ? "linear-gradient(160deg, #242b36 0%, #131a23 100%)" : "linear-gradient(160deg, #fffaf0 0%, #fef3c7 100%)";
  const qrBackground = isDark ? "#0f172a" : "#f8fafc";
  const [people, setPeople] = useState<Person[]>(initialPeople);
  const [items, setItems] = useState<BillItem[]>(initialItems);
  const [newPerson, setNewPerson] = useState("");
  const [newItemName, setNewItemName] = useState("");
  const [newItemPrice, setNewItemPrice] = useState("");
  const [restaurant, setRestaurant] = useState("");
  const [promptPay, setPromptPay] = useState("");
  const [payer, setPayer] = useState(1);
  const [billHistory, setBillHistory] = useState<BillRecord[]>(() => {
    if (typeof window === "undefined") return [];
    const savedHistory = window.localStorage.getItem("bill-splitter-history");
    return savedHistory ? JSON.parse(savedHistory) as BillRecord[] : [];
  });
  const [selectedHistoryId, setSelectedHistoryId] = useState<number | null>(null);
  const qrCanvas = useRef<HTMLCanvasElement>(null);

  const total = useMemo(() => items.reduce((sum, item) => sum + item.price, 0), [items]);
  const shares = useMemo(() => {
    return people.map((person) => ({
      person,
      amount: items.reduce((sum, item) => {
        if (!item.personIds.includes(person.id)) return sum;
        return sum + item.price / item.personIds.length;
      }, 0),
    }));
  }, [items, people]);
  const payerAmount = shares.find((share) => share.person.id === payer)?.amount ?? 0;
  const selectedBill = billHistory.find((bill) => bill.id === selectedHistoryId);
  const selectedShares = selectedBill
    ? selectedBill.people.map((person) => ({
        person,
        amount: selectedBill.items.reduce((sum, item) => item.personIds.includes(person.id) ? sum + item.price / item.personIds.length : sum, 0),
      }))
    : [];

  useEffect(() => {
    if (!qrCanvas.current || !promptPay.trim() || payerAmount <= 0) return;
    try {
      const payload = generatePayload(promptPay.trim(), { amount: payerAmount });
      QRCode.toCanvas(qrCanvas.current, payload, {
        width: 220,
        margin: 2,
        color: { dark: "#17202a", light: "#AEAEAE" },
      });
    } catch {
      const context = qrCanvas.current.getContext("2d");
      context?.clearRect(0, 0, 220, 220);
    }
  }, [payerAmount, promptPay]);

  const addPerson = () => {
    const name = newPerson.trim();
    if (!name || people.some((person) => person.name === name)) return;
    setPeople((current) => [...current, { id: Date.now(), name }]);
    setNewPerson("");
  };

  const addItem = () => {
    const name = newItemName.trim();
    const price = Number(newItemPrice);
    if (!name || !Number.isFinite(price) || price <= 0 || people.length === 0) return;
    setItems((current) => [...current, { id: Date.now(), name, price, personIds: people.map((person) => person.id) }]);
    setNewItemName("");
    setNewItemPrice("");
  };

  const updateItemPeople = (itemId: number, personIds: number[]) => {
    setItems((current) => current.map((item) => item.id === itemId ? { ...item, personIds } : item));
  };

  const removePerson = (personId: number) => {
    setPeople((current) => current.filter((person) => person.id !== personId));
    setItems((current) => current.map((item) => ({
      ...item,
      personIds: item.personIds.filter((id) => id !== personId),
    })));
    if (payer === personId) {
      setPayer(people.find((person) => person.id !== personId)?.id ?? 0);
    }
  };

  const saveBill = () => {
    if (!restaurant.trim() || people.length === 0 || items.length === 0) return;
    const record: BillRecord = {
      id: Date.now(),
      restaurant: restaurant.trim(),
      people,
      items,
      createdAt: new Date().toISOString(),
    };
    const nextHistory = [record, ...billHistory];
    setBillHistory(nextHistory);
    setSelectedHistoryId(record.id);
    window.localStorage.setItem("bill-splitter-history", JSON.stringify(nextHistory));
  };

  const openBill = (bill: BillRecord) => {
    setSelectedHistoryId(bill.id);
    setRestaurant(bill.restaurant);
    setPeople(bill.people);
    setItems(bill.items);
    setPayer(bill.people[0]?.id ?? 0);
  };

  const startNewBill = () => {
    setRestaurant("");
    setPeople([]);
    setItems([]);
    setSelectedHistoryId(null);
    setPayer(0);
  };

  const removeHistory = (billId: number) => {
    const nextHistory = billHistory.filter((bill) => bill.id !== billId);
    setBillHistory(nextHistory);
    if (selectedHistoryId === billId) setSelectedHistoryId(null);
    window.localStorage.setItem("bill-splitter-history", JSON.stringify(nextHistory));
  };

  return (
    <Box sx={{ maxWidth: 1180, mx: "auto", py: { xs: 1, md: 3 } }}>
      <FlexStack spacing={1} sx={{ mb: 4 }}>
        <Typography variant="overline" sx={{ color: palette.warning, letterSpacing: 2, fontWeight: 800 }}>
          TABLE TOOL / 01
        </Typography>
        <Typography variant="h3" sx={{ color: palette.text, fontWeight: 900, fontFamily: "Outfit, sans-serif" }}>
          หารบิลให้จบในวงเดียว
        </Typography>
        <Typography sx={{ color: palette.textSecondary, maxWidth: 680 }}>
          ใส่รายการอาหารและเครื่องดื่ม เลือกคนที่ร่วมรายการ แล้วดูยอดที่แต่ละคนต้องโอนแบบชัดเจน
        </Typography>
        <FlexStack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: 2 }}>
          <TextField
            size="small"
            label="ชื่อร้าน / รอบบิล"
            value={restaurant}
            onChange={(event) => setRestaurant(event.target.value)}
            sx={{
              maxWidth: { sm: 320 },
              "& .MuiInputBase-input": { color: palette.text },
              "& .MuiInputLabel-root": { color: palette.textSecondary },
              "& .MuiOutlinedInput-notchedOutline": { borderColor: palette.border },
            }}
          />
          <Button variant="contained" onClick={saveBill} startIcon={<ReceiptLong />} disabled={!restaurant.trim() || !people.length || !items.length} sx={{ backgroundColor: palette.warning, color: isDark ? "#171717" : "#ffffff", "&:hover": { backgroundColor: isDark ? "#d97706" : "#b45309" } }}>บันทึกบิลนี้</Button>
          <Button variant="outlined" onClick={startNewBill} sx={{ color: palette.text, borderColor: palette.border }}>เริ่มบิลใหม่</Button>
        </FlexStack>
      </FlexStack>

      <Paper sx={{ p: { xs: 2, md: 3 }, mb: 3, backgroundColor: panelBackground, border: `1px solid ${palette.border}` }}>
        <FlexStack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
          <FlexStack direction="row" spacing={1} alignItems="center"><ReceiptLong sx={{ color: palette.warning }} /><Typography variant="h6" sx={{ fontWeight: 800, color: palette.text }}>ประวัติบิลแต่ละร้าน</Typography></FlexStack>
          <Chip label={`${billHistory.length} บิล`} size="small" sx={{ color: palette.warning, backgroundColor: isDark ? "rgba(245,158,11,.12)" : "rgba(245,158,11,.08)" }} />
        </FlexStack>
        {billHistory.length === 0 ? (
          <Typography variant="body2" sx={{ color: palette.textSecondary }}>ยังไม่มีประวัติ กด “บันทึกบิลนี้” เพื่อเก็บรายละเอียดร้าน</Typography>
        ) : (
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(3, 1fr)" }, gap: 1.5 }}>
            {billHistory.map((bill) => (
              <Box key={bill.id} onClick={() => openBill(bill)} sx={{ p: 1.5, cursor: "pointer", borderRadius: 2, border: `1px solid ${selectedHistoryId === bill.id ? palette.warning : palette.border}`, backgroundColor: selectedHistoryId === bill.id ? (isDark ? "rgba(245,158,11,.1)" : "rgba(245,158,11,.08)") : softPanelBackground }}>
                <FlexStack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography sx={{ fontWeight: 800, color: palette.text }}>{bill.restaurant}</Typography>
                  <IconButton size="small" aria-label={`ลบบิล ${bill.restaurant}`} onClick={(event) => { event.stopPropagation(); removeHistory(bill.id); }} sx={{ color: palette.textSecondary }}><DeleteOutlined fontSize="small" /></IconButton>
                </FlexStack>
                <Typography variant="caption" sx={{ color: palette.textSecondary }}>{bill.people.length} คน · {bill.items.length} รายการ · {money(bill.items.reduce((sum, item) => sum + item.price, 0))}</Typography>
              </Box>
            ))}
          </Box>
        )}
        {selectedBill && (
          <Box sx={{ mt: 2, p: 2, borderRadius: 2, backgroundColor: accentPanelBackground, border: `1px solid ${isDark ? "rgba(245,158,11,.2)" : "rgba(217,119,6,.25)"}` }}>
            <Typography variant="subtitle1" sx={{ color: palette.warning, fontWeight: 800, mb: 1 }}>รายละเอียด: {selectedBill.restaurant}</Typography>
            <Typography variant="caption" sx={{ color: palette.textSecondary, display: "block", mb: 1.5 }}>รายการ: {selectedBill.items.map((item) => `${item.name} ${money(item.price)}`).join(" · ")}</Typography>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(3, 1fr)" }, gap: 1 }}>
              {selectedShares.map(({ person, amount }) => <Box key={person.id} sx={{ display: "flex", justifyContent: "space-between", gap: 1 }}><Typography variant="body2" sx={{ color: palette.text }}>{person.name}</Typography><Typography variant="body2" sx={{ color: palette.warning, fontWeight: 800 }}>{money(amount)}</Typography></Box>)}
            </Box>
          </Box>
        )}
      </Paper>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1.25fr 0.75fr" }, gap: 3 }}>
        <FlexStack spacing={3}>
          <Paper sx={{ p: { xs: 2, md: 3 }, background: isDark ? "linear-gradient(145deg, rgba(31,41,55,.9), rgba(17,24,39,.72))" : "linear-gradient(145deg, rgba(255,255,255,.92), rgba(239,246,255,.92))", border: `1px solid ${palette.border}` }}>
            <FlexStack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
              <FlexStack direction="row" spacing={1} alignItems="center"><Groups sx={{ color: palette.warning }} /><Typography variant="h6" sx={{ fontWeight: 800, color: palette.text }}>คนในบิล</Typography></FlexStack>
              <Chip label={`${people.length} คน`} size="small" sx={{ color: palette.warning, backgroundColor: isDark ? "rgba(245,158,11,.12)" : "rgba(245,158,11,.08)" }} />
            </FlexStack>
            <FlexStack direction={{ xs: "column", sm: "row" }} spacing={1}>
              <TextField fullWidth size="small" label="ชื่อเพื่อน" value={newPerson} onChange={(event) => setNewPerson(event.target.value)} onKeyDown={(event) => event.key === "Enter" && addPerson()} sx={{ "& .MuiInputBase-input": { color: palette.text }, "& .MuiInputLabel-root": { color: palette.textSecondary }, "& .MuiOutlinedInput-notchedOutline": { borderColor: palette.border } }} />
              <Button variant="contained" startIcon={<Add />} onClick={addPerson} sx={{ minWidth: 120, backgroundColor: palette.warning, color: isDark ? "#171717" : "#ffffff", "&:hover": { backgroundColor: isDark ? "#d97706" : "#b45309" } }}>เพิ่มคน</Button>
            </FlexStack>
            <FlexStack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 2 }}>
              {people.map((person) => <Chip key={person.id} label={person.name} onDelete={() => removePerson(person.id)} sx={{ color: palette.text, backgroundColor: isDark ? "rgba(148,163,184,.14)" : "rgba(148,163,184,.08)", border: `1px solid ${palette.border}` }} />)}
            </FlexStack>
          </Paper>

          <Paper sx={{ p: { xs: 2, md: 3 }, backgroundColor: panelBackground, border: `1px solid ${palette.border}` }}>
            <FlexStack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}><ReceiptLong sx={{ color: palette.warning }} /><Typography variant="h6" sx={{ fontWeight: 800, color: palette.text }}>รายการอาหารและเครื่องดื่ม</Typography></FlexStack>
            <FlexStack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mb: 2 }}>
              <TextField fullWidth size="small" label="ชื่อรายการ" value={newItemName} onChange={(event) => setNewItemName(event.target.value)} sx={{ "& .MuiInputBase-input": { color: palette.text }, "& .MuiInputLabel-root": { color: palette.textSecondary }, "& .MuiOutlinedInput-notchedOutline": { borderColor: palette.border } }} />
              <TextField size="small" label="ราคา (บาท)" type="number" value={newItemPrice} onChange={(event) => setNewItemPrice(event.target.value)} sx={{ "& .MuiInputBase-input": { color: palette.text }, "& .MuiInputLabel-root": { color: palette.textSecondary }, "& .MuiOutlinedInput-notchedOutline": { borderColor: palette.border } }} />
              <Button variant="outlined" startIcon={<Add />} onClick={addItem} sx={{ minWidth: 120, color: palette.text, borderColor: palette.border }}>เพิ่มรายการ</Button>
            </FlexStack>
            <FlexStack spacing={1.5}>
              {items.map((item) => (
                <Box key={item.id} sx={{ p: 1.5, border: `1px solid ${palette.border}`, borderRadius: 2, backgroundColor: softPanelBackground }}>
                  <FlexStack direction="row" alignItems="center" justifyContent="space-between" gap={2}>
                    <FlexStack direction="row" spacing={1} alignItems="center"><LocalCafe sx={{ color: "#fb923c", fontSize: 20 }} /><Typography sx={{ fontWeight: 700, color: palette.text }}>{item.name}</Typography></FlexStack>
                    <FlexStack direction="row" spacing={1} alignItems="center"><Typography sx={{ color: palette.warning, fontWeight: 800 }}>{money(item.price)}</Typography><IconButton size="small" onClick={() => setItems((current) => current.filter((entry) => entry.id !== item.id))} sx={{ color: palette.textSecondary }}><DeleteOutlined fontSize="small" /></IconButton></FlexStack>
                  </FlexStack>
                  <Select multiple fullWidth size="small" value={item.personIds} onChange={(event) => updateItemPeople(item.id, event.target.value as number[])} sx={{ mt: 1.5, backgroundColor: isDark ? "rgba(15,23,42,.4)" : "rgba(255,255,255,.8)", color: palette.text }} renderValue={(selected) => `${(selected as number[]).map((id) => people.find((person) => person.id === id)?.name).filter(Boolean).join(", ") || "ยังไม่เลือกคน"}`}>
                    {people.map((person) => <MenuItem key={person.id} value={person.id}>{person.name}</MenuItem>)}
                  </Select>
                </Box>
              ))}
            </FlexStack>
          </Paper>
        </FlexStack>

        <FlexStack spacing={3}>
          <Paper sx={{ p: { xs: 2, md: 3 }, background: summaryBackground, border: `1px solid ${isDark ? "rgba(245,158,11,.28)" : "rgba(217,119,6,.18)"}` }}>
            <FlexStack direction="row" justifyContent="space-between" alignItems="center"><Typography variant="h6" sx={{ fontWeight: 800, color: palette.text }}>สรุปยอด</Typography><AttachMoney sx={{ color: palette.warning }} /></FlexStack>
            <Typography variant="h3" sx={{ color: palette.warning, fontWeight: 900, mt: 1 }}>{money(total)}</Typography>
            <Typography variant="caption" sx={{ color: palette.textSecondary }}>ยอดรวมจากทุกรายการ</Typography>
            <Divider sx={{ my: 2, borderColor: isDark ? "rgba(255,255,255,.08)" : "rgba(15,23,42,.08)" }} />
            <FlexStack spacing={1.5}>
              {shares.map(({ person, amount }) => <Box key={person.id} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><Typography sx={{ color: palette.text }}>{person.name}</Typography><Typography sx={{ color: palette.warning, fontWeight: 800 }}>{money(amount)}</Typography></Box>)}
            </FlexStack>
          </Paper>

          <Paper sx={{ p: { xs: 2, md: 3 }, backgroundColor: isDark ? "#0f172a" : "#f8fafc", color: isDark ? "#f8fafc" : "#17202a", border: `1px solid ${palette.border}` }}>
            <FlexStack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}><QrCode2 sx={{ color: palette.warning }} /><Typography variant="h6" sx={{ fontWeight: 900, color: palette.text }}>QR โอนเงิน</Typography></FlexStack>
            <Typography variant="body2" sx={{ color: palette.textSecondary, mb: 2 }}>สร้าง QR พร้อมยอดของคนที่เลือก สำหรับสแกนผ่านแอปธนาคารที่รองรับ PromptPay</Typography>
            <TextField fullWidth size="small" label="เลขพร้อมเพย์ / เบอร์โทรศัพท์" value={promptPay} onChange={(event) => setPromptPay(event.target.value)} sx={{ mb: 1.5, backgroundColor: isDark ? "rgba(15,23,42,.6)" : "white", "& .MuiInputBase-input": { color: palette.text }, "& .MuiInputLabel-root": { color: palette.textSecondary }, "& .MuiOutlinedInput-notchedOutline": { borderColor: palette.border } }} />
            <Select fullWidth size="small" value={payer} onChange={(event) => setPayer(Number(event.target.value))} sx={{ mb: 2, backgroundColor: isDark ? "rgba(15,23,42,.6)" : "white", color: palette.text, "& .MuiSelect-icon": { color: palette.textSecondary } }}>
              {people.map((person) => <MenuItem key={person.id} value={person.id}>{person.name} • {money(shares.find((share) => share.person.id === person.id)?.amount ?? 0)}</MenuItem>)}
            </Select>
            <Box sx={{ minHeight: 230, display: "grid", placeItems: "center", backgroundColor: qrBackground, borderRadius: 2 }}>
              {promptPay && payerAmount > 0 ? <canvas ref={qrCanvas} aria-label="QR code สำหรับโอนเงิน" /> : <FlexStack alignItems="center" spacing={1} sx={{ color: isDark ? "#94a3b8" : "#64748b" }}><QrCode2 sx={{ fontSize: 56 }} /><Typography variant="caption">กรอกพร้อมเพย์เพื่อสร้าง QR</Typography></FlexStack>}
            </Box>
            <Typography variant="body2" sx={{ textAlign: "center", mt: 1.5, color: palette.textSecondary }}>ยอดโอนของ {people.find((person) => person.id === payer)?.name}: <strong style={{ color: palette.warning }}>{money(payerAmount)}</strong></Typography>
          </Paper>
        </FlexStack>
      </Box>
    </Box>
  );
}
