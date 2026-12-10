"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Bolt,
  Calculate,
  Casino,
  CasinoOutlined,
  Close,
  Groups,
  LocalFireDepartment,
  Numbers,
  PestControl,
  PlayArrow,
  QuestionMark,
  SportsEsports,
} from "@mui/icons-material";
import {
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Paper,
  Typography,
} from "@mui/material";
import { getThemeColors, type AppThemeMode } from "@/theme/theme";

export type MiniGameId =
  | "bomb-party"
  | "finger-chooser"
  | "forbidden-word"
  | "quick-category"
  | "rock-paper-scissors"
  | "crocodile"
  | "dice-guess"
  | "counting-number"
  | "math-blitz"
  | "number-guess";

export type MiniGame = {
  id: MiniGameId;
  title: string;
  icon: ReactNode;
  description: string;
  rules: string;
};

export const miniGames: MiniGame[] = [
  {
    id: "bomb-party",
    title: "Bomb Party / Pass the Bomb",
    icon: <LocalFireDepartment />,
    description: "ส่งเครื่องต่อกันและตอบโจทย์ให้ทันก่อนเวลาหมด",
    rules: "สุ่มโจทย์ คนถือเครื่องต้องตอบแล้วส่งต่อ คนที่ถือเครื่องตอนหมดเวลาต้องดื่ม",
  },
  {
    id: "finger-chooser",
    title: "Finger Chooser / Chwazi",
    icon: <SportsEsports />,
    description: "วางนิ้วพร้อมกันแล้วสุ่มเลือกผู้รับกรรม",
    rules: "ให้ทุกคนวางนิ้วบนหน้าจอเพื่อสุ่มเลือกคนที่ต้องดื่ม",
  },
  {
    id: "forbidden-word",
    title: "คำต้องห้าม",
    icon: <QuestionMark />,
    description: "ตั้งคำที่ห้ามพูด ใครหลุดพูดต้องดื่ม",
    rules: "เลือกคำต้องห้าม 1 คำ แล้วเล่นต่อจนกว่าจะมีคนพูดคำนั้น",
  },
  {
    id: "quick-category",
    title: "หมวดหมู่สายฟ้าแลบ",
    icon: <Bolt />,
    description: "พูดคำในหมวดเดียวกันให้ไว ห้ามซ้ำ",
    rules: "กำหนดหมวดแล้วพูดวนไป ใครคิดไม่ทันหรือพูดซ้ำต้องดื่ม",
  },
  {
    id: "rock-paper-scissors",
    title: "เป่ายิ้งฉุบตัดสิน",
    icon: <Casino />,
    description: "จับคู่เป่ายิ้งฉุบหาคนรับบทลงโทษ",
    rules: "ผู้แพ้ของแต่ละคู่ดื่ม 1 อึก",
  },
  {
    id: "crocodile",
    title: "Digital Crocodile Dentist",
    icon: <PestControl />,
    description: "กดฟันจระเข้ทีละซี่ ใครเจอฟันผุโดนงับ",
    rules: "ผลัดกันกดฟันจระเข้ ใครโดนงับต้องดื่ม",
  },
  {
    id: "dice-guess",
    title: "Dice Guessing Party",
    icon: <CasinoOutlined />,
    description: "ทายผลลูกเต๋าแล้วลุ้นผลทอย",
    rules: "เลือกคำทายก่อนทอยลูกเต๋า ถ้าทายผิดรับบทลงโทษประจำรอบ",
  },
  {
    id: "counting-number",
    title: "นับเลขไม่เกิน 3 ตัว",
    icon: <Numbers />,
    description: "ผลัดกันนับครั้งละ 1 ถึง 3 ตัว",
    rules: "ตั้งเลขเป้าหมายแล้วผลัดกันนับ ใครโดนเลขเป้าหมายต้องดื่ม",
  },
  {
    id: "math-blitz",
    title: "Math Blitz / โจทย์เลขเจ้าปัญหา",
    icon: <Calculate />,
    description: "แก้โจทย์เลขให้ไวภายใน 5 วินาที",
    rules: "ตอบโจทย์เลขจากตัวเลือกให้ทันเวลา ตอบผิดหรือหมดเวลาต้องดื่ม",
  },
  {
    id: "number-guess",
    title: "ทายเลขพร้อมกัน",
    icon: <Groups />,
    description: "ทายเลขให้ใกล้ที่สุด เลือกเล่นต่อเนื่องหรือแข่งจับเวลา 3 ข้อ",
    rules: "ในหนึ่งห้องมีคนตั้งโจทย์ได้ 1 คน ตั้งเลขลับ 1–100 แล้วให้คนอื่นส่งคำทาย เมื่อคนตั้งโจทย์เฉลย คนที่ใกล้ที่สุดได้ 1 คะแนน ทายถูกเป๊ะได้ 2 คะแนน เล่นต่อได้ไม่จำกัด",
  },
];

export default function MiniGamesModule({ mode }: { mode: AppThemeMode }) {
  const router = useRouter();
  const palette = getThemeColors(mode);
  const isDark = mode === "dark";
  const [selectedGame, setSelectedGame] = useState<MiniGame | null>(null);

  return (
    <Box sx={{ maxWidth: 1100, mx: "auto", py: { xs: 1, md: 3 } }}>
      <Typography variant="overline" sx={{ color: palette.warning, letterSpacing: 2, fontWeight: 800 }}>
        MINI GAME HUB / 01
      </Typography>
      <Typography variant="h3" sx={{ color: palette.text, fontFamily: "Outfit, sans-serif", fontWeight: 900, mt: 1 }}>
        เลือกมินิเกมได้เลย
      </Typography>
      <Typography sx={{ color: palette.textSecondary, maxWidth: 650, mt: 1, mb: 4 }}>
        เปิดเล่นมินิเกมได้โดยตรง หรือเลือกเกมเพื่อดูรายละเอียดกติกา
      </Typography>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(3, 1fr)" }, gap: 2 }}>
        {miniGames.map((game) => (
          <Paper key={game.id} sx={{ p: 2.5, minHeight: 210, display: "flex", flexDirection: "column", border: `1px solid ${palette.border}`, background: isDark ? "linear-gradient(145deg, rgba(31,41,55,.92), rgba(17,24,39,.78))" : "linear-gradient(145deg, rgba(255,255,255,.97), rgba(239,246,255,.92))" }}>
            <Box sx={{ color: palette.warning, mb: 1 }}>{game.icon}</Box>
            <Typography variant="h6" sx={{ color: palette.text, fontWeight: 800 }}>{game.title}</Typography>
            <Typography variant="body2" sx={{ color: palette.textSecondary, mt: 1, flexGrow: 1 }}>{game.description}</Typography>
            <Button variant="contained" startIcon={<PlayArrow />} onClick={() => game.id === "number-guess" ? router.push("/mini-games/number-guess/modes") : setSelectedGame(game)} sx={{ mt: 2, backgroundColor: palette.warning, color: isDark ? "#171717" : "#ffffff", fontWeight: 800 }}>
              {game.id === "number-guess" ? "เลือกโหมด" : "ดูวิธีเล่น"}
            </Button>
          </Paper>
        ))}
      </Box>

      <Dialog open={Boolean(selectedGame)} onClose={() => setSelectedGame(null)} maxWidth="sm" fullWidth>
        {selectedGame && (
          <>
            <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", color: palette.text, fontWeight: 800 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>{selectedGame.icon}{selectedGame.title}</Box>
              <Button onClick={() => setSelectedGame(null)} sx={{ minWidth: 0, color: palette.textSecondary }} aria-label="ปิด"><Close /></Button>
            </DialogTitle>
            <DialogContent>
              <Typography sx={{ color: palette.text, lineHeight: 1.8, mb: 2 }}>{selectedGame.rules}</Typography>
              <Button fullWidth variant="contained" onClick={() => setSelectedGame(null)} sx={{ background: "linear-gradient(135deg, #ec4899, #8b5cf6)", fontWeight: 800 }}>
                ปิด
              </Button>
            </DialogContent>
          </>
        )}
      </Dialog>
    </Box>
  );
}
