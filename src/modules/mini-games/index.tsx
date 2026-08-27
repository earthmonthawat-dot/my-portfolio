"use client";

import { useState, type ReactNode } from "react";
import {
  Bolt,
  Casino,
  Calculate,
  Close,
  LocalFireDepartment,
  Numbers,
  PlayArrow,
  QuestionMark,
  SportsEsports,
  CasinoOutlined,
  PestControl,
} from "@mui/icons-material";
import { Box, Button, Dialog, DialogContent, DialogTitle, Paper, Typography } from "@mui/material";
import { colors } from "@/theme/theme";

type MiniGame = {
  id: string;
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
    rules: "สุ่มโจทย์ เช่น ชื่อประเทศขึ้นต้นด้วย A คนถือเครื่องต้องตอบแล้วส่งต่อ คนที่ถือเครื่องตอนระเบิดต้องดื่ม",
  },
  {
    id: "finger-chooser",
    title: "Finger Chooser / Chwazi",
    icon: <SportsEsports />,
    description: "วางนิ้วพร้อมกันแล้วสุ่มเลือกผู้รับกรรม",
    rules: "ให้ทุกคนวางนิ้วบนหน้าจอ ใช้ Chwazi หรือ Tap Roulette สุ่มเลือกคนที่ต้องดื่ม",
  },
  {
    id: "forbidden-word",
    title: "คำต้องห้าม",
    icon: <QuestionMark />,
    description: "ตั้งคำที่ห้ามพูด ใครหลุดพูดต้องดื่ม",
    rules: "เลือกคำต้องห้าม 1 คำ เช่น ‘ดื่ม’ แล้วเล่นต่อจนกว่าจะมีคนพูดคำนั้น",
  },
  {
    id: "quick-category",
    title: "หมวดหมู่สายฟ้าแลบ",
    icon: <Bolt />,
    description: "พูดคำในหมวดเดียวกันให้ไว ห้ามซ้ำ",
    rules: "กำหนดหมวด เช่น ผลไม้ แล้วพูดวนไป ใครคิดไม่ทันหรือพูดซ้ำต้องดื่ม",
  },
  {
    id: "rock-paper-scissors",
    title: "เป่ายิ้งฉุบตัดสิน",
    icon: <Casino />,
    description: "จับคู่เป่ายิ้งฉุบหาคนรับบทลงโทษ",
    rules: "ทุกคนจับคู่เป่ายิ้งฉุบพร้อมกัน ผู้แพ้ของแต่ละคู่ดื่ม 1 อึก",
  },
  {
    id: "crocodile",
    title: "Digital Crocodile Dentist",
    icon: <PestControl />,
    description: "กดฟันจระเข้ทีละซี่ ใครเจอฟันผุโดนงับ",
    rules: "ผลัดกันกดฟันจระเข้ทีละ 1 ซี่ ฟันธรรมดาจะยุบลง แต่ถ้าโดนฟันผุ จระเข้จะงับและผู้เล่นคนนั้นต้องดื่ม",
  },
  {
    id: "dice-guess",
    title: "Dice Guessing Party",
    icon: <CasinoOutlined />,
    description: "ทายสูงต่ำ คู่คี่ เลขตรง หรือตอง แล้วลุ้นผลทอย",
    rules: "เลือกคำทายก่อนทอยลูกเต๋า 2 หรือ 3 ลูก ถ้าทายถูกจะรอดตัว แต่ถ้าผิดรับบทลงโทษประจำรอบ",
  },
  {
    id: "counting-number",
    title: "นับเลขไม่เกิน 3 ตัว",
    icon: <Numbers />,
    description: "ผลัดกันนับครั้งละ 1 ถึง 3 ตัว ใครโดนเลขเป้าหมายต้องดื่ม",
    rules: "ตั้งเลขเป้าหมายลับ แล้วผลัดกันนับได้ครั้งละ 1 ถึง 3 ตัว ใครนับโดนเลขเป้าหมายต้องดื่ม",
  },
  {
    id: "math-blitz",
    title: "Math Blitz / โจทย์เลขเจ้าปัญหา",
    icon: <Calculate />,
    description: "แก้โจทย์บวก ลบ คูณ ให้ไวภายใน 5 วินาที",
    rules: "ตอบโจทย์เลขจากตัวเลือก 4 ข้อให้ทันเวลา ตอบถูกได้คะแนน แต่ตอบผิดหรือหมดเวลาจะจบทันที",
  },
];

export default function MiniGamesModule() {
  const [selectedGame, setSelectedGame] = useState<MiniGame | null>(null);

  return (
    <Box sx={{ maxWidth: 1100, mx: "auto", py: { xs: 1, md: 3 } }}>
      <Typography variant="overline" sx={{ color: "#f59e0b", letterSpacing: 2, fontWeight: 800 }}>
        MINI GAME HUB / 01
      </Typography>
      <Typography variant="h3" sx={{ color: colors.text, fontFamily: "Outfit, sans-serif", fontWeight: 900, mt: 1 }}>
        เลือกมินิเกมได้เลย
      </Typography>
      <Typography sx={{ color: colors.textSecondary, maxWidth: 650, mt: 1, mb: 4 }}>
        เปิดเล่นมินิเกมได้โดยตรง ไม่ต้องจั่วไพ่ หรือใช้หน้านี้เป็นเมนูเลือกเกมสำหรับการ์ด 6
      </Typography>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(3, 1fr)" }, gap: 2 }}>
        {miniGames.map((game) => (
          <Paper key={game.id} sx={{ p: 2.5, minHeight: 210, display: "flex", flexDirection: "column", border: `1px solid ${colors.border}`, background: "linear-gradient(145deg, rgba(31,41,55,.92), rgba(17,24,39,.78))" }}>
            <Box sx={{ color: "#fbbf24", mb: 1 }}>{game.icon}</Box>
            <Typography variant="h6" sx={{ color: colors.text, fontWeight: 800 }}>{game.title}</Typography>
            <Typography variant="body2" sx={{ color: colors.textSecondary, mt: 1, flexGrow: 1 }}>{game.description}</Typography>
            <Button variant="contained" startIcon={<PlayArrow />} onClick={() => setSelectedGame(game)} sx={{ mt: 2, backgroundColor: "#f59e0b", color: "#171717", fontWeight: 800, "&:hover": { backgroundColor: "#d97706" } }}>
              ดูกติกาและเริ่ม
            </Button>
            {game.id === "finger-chooser" && (
              <Button href="/mini-games/finger-chooser" variant="outlined" sx={{ mt: 1, color: "#fbbf24", borderColor: "rgba(251,191,36,.5)" }}>
                เปิดโหมดเต็มจอ
              </Button>
            )}
            {game.id === "crocodile" && (
              <Button href="/mini-games/crocodile" variant="outlined" sx={{ mt: 1, color: "#fbbf24", borderColor: "rgba(251,191,36,.5)" }}>
                เปิดโหมดเต็มจอ
              </Button>
            )}
            {game.id === "dice-guess" && (
              <Button href="/mini-games/dice-guess" variant="outlined" sx={{ mt: 1, color: "#fbbf24", borderColor: "rgba(251,191,36,.5)" }}>
                เปิดโหมดเต็มจอ
              </Button>
            )}
            {game.id === "counting-number" && (
              <Button href="/mini-games/counting-number" variant="outlined" sx={{ mt: 1, color: "#fbbf24", borderColor: "rgba(251,191,36,.5)" }}>
                เปิดโหมดเต็มจอ
              </Button>
            )}
            {game.id === "math-blitz" && (
              <Button href="/mini-games/math-blitz" variant="outlined" sx={{ mt: 1, color: "#fbbf24", borderColor: "rgba(251,191,36,.5)" }}>
                เปิดโหมดเต็มจอ
              </Button>
            )}
          </Paper>
        ))}
      </Box>

      <Dialog open={Boolean(selectedGame)} onClose={() => setSelectedGame(null)} maxWidth="sm" fullWidth>
        {selectedGame && (
          <>
            <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", color: colors.text, fontWeight: 800 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>{selectedGame.icon}{selectedGame.title}</Box>
              <Button onClick={() => setSelectedGame(null)} sx={{ minWidth: 0, color: colors.textSecondary }} aria-label="ปิด"><Close /></Button>
            </DialogTitle>
            <DialogContent>
              <Typography sx={{ color: colors.text, lineHeight: 1.8, mb: 2 }}>{selectedGame.rules}</Typography>
              <Button fullWidth variant="contained" onClick={() => setSelectedGame(null)} sx={{ background: "linear-gradient(135deg, #ec4899, #8b5cf6)", fontWeight: 800 }}>
                จบเกมและกลับไปเมนู
              </Button>
            </DialogContent>
          </>
        )}
      </Dialog>
    </Box>
  );
}
