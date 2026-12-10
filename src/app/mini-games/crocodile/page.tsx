"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, RotateCcw, Settings, UserRound, Volume2, VolumeX } from "lucide-react";
import { Box, Button, IconButton, MenuItem, Select, TextField, Typography } from "@mui/material";
import { useRouter } from "next/navigation";
import { useVisitorName } from "@/components/atoms/VisitorGate";

const randomChance = (chance: number) => {
  const bytes = new Uint32Array(1);
  window.crypto.getRandomValues(bytes);
  return bytes[0] / 4294967296 < chance;
};

const playTone = (frequency: number, duration: number) => {
  const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return;
  const context = new AudioContextClass();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.frequency.value = frequency;
  oscillator.type = "square";
  gain.gain.setValueAtTime(0.08, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + duration);
};

export default function CrocodileDentistPage() {
  const router = useRouter();
  const visitorName = useVisitorName();
  const [toothCount, setToothCount] = useState(20);
  const [trapTooth, setTrapTooth] = useState(() => Math.floor(Math.random() * 20));
  const [pressed, setPressed] = useState<number[]>([]);
  const [bittenBy, setBittenBy] = useState("");
  const [player, setPlayer] = useState("");
  const [players, setPlayers] = useState<string[]>(() => visitorName ? [visitorName] : []);
  const [instantSnap, setInstantSnap] = useState(false);
  const [shake, setShake] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [customTrap, setCustomTrap] = useState("");
  const gameOver = Boolean(bittenBy);
  const teeth = useMemo(() => Array.from({ length: toothCount }, (_, index) => index), [toothCount]);
  const toothRows = useMemo(() => [teeth.slice(0, Math.ceil(toothCount / 2)), teeth.slice(Math.ceil(toothCount / 2))], [teeth, toothCount]);
  const nextPlayer = players.length ? players[pressed.length % players.length] : "ผู้เล่นคนถัดไป";

  const reset = () => {
    const trap = customTrap ? Math.min(Math.max(Number(customTrap) - 1, 0), toothCount - 1) : Math.floor(Math.random() * toothCount);
    setTrapTooth(trap);
    setPressed([]);
    setBittenBy("");
    setShake(false);
  };

  const addPlayer = () => {
    const name = player.trim();
    if (!name || players.includes(name)) return;
    setPlayers((current) => [...current, name]);
    setPlayer("");
  };

  const pressTooth = (tooth: number) => {
    if (gameOver || pressed.includes(tooth)) return;
    if (tooth === trapTooth) {
      setBittenBy(nextPlayer);
      setShake(true);
      if (soundEnabled) playTone(90, 0.35);
      window.setTimeout(() => setShake(false), 500);
      return;
    }
    setPressed((current) => [...current, tooth]);
    if (soundEnabled) playTone(320, 0.08);
    if (instantSnap && randomChance(0.2)) {
      setBittenBy(nextPlayer);
      setShake(true);
    }
  };

  return (
    <Box className="min-h-screen w-screen overflow-hidden select-none bg-slate-950 text-slate-50" sx={{ touchAction: "none", background: "radial-gradient(circle at 50% 35%, #164e63 0%, #0f172a 46%, #020617 100%)", animation: shake ? "shake .45s ease-in-out" : "none" }}>
      <Box className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4 md:px-8" sx={{ maxWidth: 980 }}>
        <Box className="flex items-center gap-1">
          <Button onClick={() => router.push("/mini-games")} startIcon={<ArrowLeft size={18} />} sx={{ color: "#cbd5e1" }}>กลับ</Button>
          <IconButton onClick={() => document.getElementById("crocodile-controls")?.scrollIntoView({ behavior: "smooth", block: "center" })} sx={{ color: "#94a3b8" }} aria-label="เปิดการตั้งค่า"><Settings size={18} /></IconButton>
        </Box>
        <Box className="flex items-center gap-2 rounded-full border border-cyan-300/40 bg-cyan-300/10 px-4 py-1.5 shadow-[0_0_22px_rgba(34,211,238,.2)]"><Typography className="text-xs font-black tracking-[.24em]" sx={{ color: "#67e8f9" }}>LEVEL 1</Typography></Box>
        <Box className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5"><UserRound size={16} color="#fbbf24" /><Typography className="text-xs font-bold" sx={{ color: "#f8fafc" }}>{nextPlayer} TURN</Typography></Box>
        <IconButton onClick={() => setSoundEnabled((enabled) => !enabled)} sx={{ color: soundEnabled ? "#67e8f9" : "#64748b" }} aria-label="เปิดปิดเสียง">{soundEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}</IconButton>
      </Box>

      <Box sx={{ maxWidth: 980, mx: "auto", textAlign: "center", pt: { xs: 3, md: 5 } }}>
        <Box className="mb-8 flex items-center justify-center gap-2"><Settings size={17} color="#94a3b8" /><Typography className="text-xs font-bold uppercase tracking-[.24em]" sx={{ color: "#94a3b8" }}>Premium party mode</Typography></Box>
        <Typography variant="h3" className="text-4xl font-black md:text-6xl" sx={{ fontWeight: 900, fontFamily: "Outfit, sans-serif" }}>จระเข้งับนิ้วดิจิทัล</Typography>
        <Typography sx={{ color: "#94a3b8", mt: 1 }}>ผลัดกันกดฟันทีละซี่ ใครเจอฟันผุโดนงับและต้องดื่ม</Typography>

        <Box id="crocodile-controls" sx={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 1.5, mt: 3 }}>
          <TextField size="small" label="ชื่อผู้เล่น" value={player} onChange={(event) => setPlayer(event.target.value)} onKeyDown={(event) => event.key === "Enter" && addPlayer()} sx={{ width: 180, "& .MuiInputBase-input": { color: "#fff" }, "& .MuiInputLabel-root": { color: "#94a3b8" } }} />
          <Button onClick={addPlayer} variant="outlined" sx={{ color: "#67e8f9", borderColor: "#155e75" }}>เพิ่มผู้เล่น</Button>
          <Select size="small" value={toothCount} onChange={(event) => { setToothCount(Number(event.target.value)); setPressed([]); setBittenBy(""); }} sx={{ color: "#fff", minWidth: 120, "& .MuiSelect-icon": { color: "#94a3b8" } }}>
            {[8, 10, 12, 16, 20].map((count) => <MenuItem key={count} value={count}>{count} ซี่</MenuItem>)}
          </Select>
          <Button onClick={() => setInstantSnap((value) => !value)} variant={instantSnap ? "contained" : "outlined"} sx={{ color: instantSnap ? "#082f49" : "#facc15", backgroundColor: instantSnap ? "#facc15" : "transparent", borderColor: "#a16207" }}>สุ่มงับทันที</Button>
        </Box>

        <Box sx={{ mt: 2, color: "#94a3b8", fontSize: 13 }}>ผู้เล่น: {players.length ? players.join(" · ") : "เพิ่มชื่อผู้เล่นเพื่อแสดงเทิร์น"}</Box>

        <motion.div animate={{ scale: shake ? [1, 1.025, .985, 1] : 1 }} transition={{ duration: .45 }} style={{ position: "relative", maxWidth: 900, margin: "32px auto 0" }}>
          <Box sx={{ position: "relative", overflow: "hidden", px: { xs: 1.5, md: 4 }, pt: { xs: 2, md: 3 }, pb: { xs: 2.5, md: 4 }, borderRadius: "46% 46% 24% 24% / 24% 24% 18% 18%", background: "linear-gradient(145deg, #4d7c0f 0%, #365314 25%, #1a2e05 72%, #0b1703 100%)", border: "5px solid #365314", boxShadow: "0 24px 70px rgba(0,0,0,.6), inset 0 0 55px rgba(0,0,0,.48)", "&::before": { content: '""', position: "absolute", inset: 0, opacity: .28, pointerEvents: "none", backgroundImage: "radial-gradient(ellipse at 20% 30%, rgba(190,218,104,.5) 0 1px, transparent 2px), radial-gradient(ellipse at 70% 65%, rgba(0,0,0,.7) 0 2px, transparent 3px), radial-gradient(ellipse at 45% 15%, rgba(190,218,104,.35) 0 1px, transparent 2px)", backgroundSize: "34px 28px, 42px 36px, 26px 32px" } }}>
            <Box sx={{ position: "relative", zIndex: 1, display: "flex", justifyContent: "space-around", alignItems: "center", px: { xs: 2, md: 10 }, mb: 1 }}>
              {["ซ้าย", "ขวา"].map((side) => <Box key={side} sx={{ width: { xs: 48, md: 70 }, height: { xs: 48, md: 70 }, borderRadius: "50% 50% 44% 44%", background: "linear-gradient(145deg, #65a30d, #1a2e05)", border: "3px solid #1f3b08", display: "grid", placeItems: "center", boxShadow: "inset 0 -8px 12px rgba(0,0,0,.45), 0 5px 12px rgba(0,0,0,.3)" }}><Box sx={{ width: 23, height: 30, borderRadius: "50%", backgroundColor: "#d9f99d", display: "grid", placeItems: "center", boxShadow: "0 0 9px #bef264" }}><Box sx={{ width: 8, height: 17, borderRadius: "50%", backgroundColor: "#111827" }} /></Box></Box>)}
            </Box>
            <Box sx={{ position: "relative", zIndex: 1, display: "flex", justifyContent: "center", gap: 4, mb: 2 }}><Box sx={{ width: 25, height: 10, borderRadius: "50%", backgroundColor: "#172b05", transform: "rotate(-10deg)" }} /><Box sx={{ width: 25, height: 10, borderRadius: "50%", backgroundColor: "#172b05", transform: "rotate(10deg)" }} /></Box>
            <motion.div animate={{ height: gameOver ? 58 : 116, y: gameOver ? 34 : 0 }} transition={{ type: "spring", stiffness: 360, damping: 20 }} style={{ position: "relative", zIndex: 2, overflow: "hidden", borderRadius: "50% 50% 38% 38%", background: "radial-gradient(ellipse at 50% 10%, #111827 0%, #020617 68%)", border: "4px solid #172b05", boxShadow: "inset 0 0 30px #000, 0 7px 15px rgba(0,0,0,.45)" }} />
            <motion.div animate={{ y: gameOver ? -32 : 0, scaleX: gameOver ? 1.04 : 1 }} transition={{ type: "spring", stiffness: 380, damping: 22 }} style={{ position: "relative", zIndex: 3, marginTop: -4 }}>
              <Box sx={{ height: 12, mx: { xs: 1, md: 3 }, borderRadius: "50%", backgroundColor: "#020617", boxShadow: "0 -3px 8px rgba(0,0,0,.5)" }} />
            </motion.div>
            <Box sx={{ position: "relative", zIndex: 4, display: "flex", flexDirection: "column", alignItems: "center", gap: { xs: 1.5, md: 2 }, px: { xs: 1, md: 3 }, mt: -2 }}>
              {toothRows.map((row, rowIndex) => {
                const rowCenter = (row.length - 1) / 2;
                return (
                  <Box key={rowIndex} sx={{ display: "flex", justifyContent: "center", alignItems: "flex-end", gap: { xs: .45, sm: .8, md: 1.25 }, width: "100%" }}>
                    {row.map((tooth) => {
                      const isPressed = pressed.includes(tooth);
                      const isTrap = tooth === trapTooth;
                      const rowPosition = row.indexOf(tooth);
                      const curve = (rowPosition - rowCenter) ** 2 * .85;
                      return <motion.button key={tooth} onClick={() => pressTooth(tooth)} disabled={isPressed || gameOver} whileTap={{ scale: .8, y: 12 }} animate={{ y: isPressed ? 24 : curve + (gameOver ? -18 : 0), opacity: isPressed ? .38 : 1, rotate: (rowPosition - rowCenter) * -3 }} transition={{ type: "spring", stiffness: 420, damping: 22 }} style={{ width: "clamp(25px, 7vw, 62px)", height: "clamp(48px, 9vw, 76px)", flex: "0 1 auto", border: "3px solid #d1d5db", borderRadius: "48% 48% 36% 36%", background: "linear-gradient(110deg, #f9fafb 0%, #d1d5db 45%, #9ca3af 100%)", boxShadow: "0 7px 0 #6b7280, inset -5px -4px 8px rgba(0,0,0,.18)", cursor: isPressed || gameOver ? "default" : "pointer", position: "relative" }} aria-label={`ฟันซี่ที่ ${tooth + 1}`} data-trap={isTrap} />;
                    })}
                  </Box>
                );
              })}
            </Box>
            <motion.div animate={{ y: gameOver ? -28 : 0 }} transition={{ type: "spring", stiffness: 380, damping: 22 }} style={{ position: "relative", zIndex: 2, marginTop: 16 }}><Box sx={{ height: { xs: 55, md: 82 }, borderRadius: "28% 28% 48% 48%", background: "linear-gradient(180deg, #020617, #111827)", border: "4px solid #172b05", boxShadow: "inset 0 -14px 20px rgba(0,0,0,.7)" }} /></motion.div>
            {gameOver && <Box sx={{ position: "absolute", zIndex: 5, inset: 10, borderRadius: "40%", border: "3px solid rgba(248,113,113,.7)", boxShadow: "0 0 35px rgba(248,113,113,.7)", animation: "shockwave .7s ease-out infinite", pointerEvents: "none" }} />}
          </Box>
        </motion.div>

        <Typography sx={{ mt: 2, color: "#facc15", fontWeight: 800 }}>{gameOver ? `โดนงับแล้ว! ${bittenBy} ดื่มเลย 🍺` : `ตาของ ${nextPlayer} · กดฟัน 1 ซี่`}</Typography>
        <Button onClick={reset} startIcon={<RotateCcw size={18} />} variant="contained" sx={{ mt: 2, mb: 3, backgroundColor: "#f43f5e", fontWeight: 800 }}>เริ่มใหม่ / เล่นอีกครั้ง</Button>
        <Box sx={{ display: "flex", justifyContent: "center", gap: 1, alignItems: "center" }}><TextField size="small" label="กำหนดฟันผุ (เลขซี่)" type="number" value={customTrap} onChange={(event) => setCustomTrap(event.target.value)} sx={{ width: 190, "& .MuiInputBase-input": { color: "#fff" }, "& .MuiInputLabel-root": { color: "#94a3b8" } }} /><Typography sx={{ color: "#64748b", fontSize: 12 }}>เว้นว่างเพื่อสุ่ม</Typography></Box>
      </Box>
      <style>{`@keyframes shake { 0%,100% { transform: translate(0); } 20% { transform: translate(-9px, 4px); } 40% { transform: translate(8px, -4px); } 60% { transform: translate(-6px, 3px); } 80% { transform: translate(5px, -2px); } }`}</style>
    </Box>
  );
}
