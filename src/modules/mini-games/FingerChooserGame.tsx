"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useRouter } from "next/navigation";
import ArrowBack from "@mui/icons-material/ArrowBack";
import { Box, Button, Typography } from "@mui/material";

const COLORS = ["#fb923c", "#38bdf8", "#f472b6", "#4ade80", "#a78bfa", "#facc15", "#2dd4bf", "#fb7185"];
const WAIT_MS = 2500;

type Finger = {
  id: number;
  x: number;
  y: number;
  color: string;
};

type Phase = "idle" | "waiting" | "selected";

export default function FingerChooserGame() {
  const router = useRouter();
  const [fingers, setFingers] = useState<Finger[]>([]);
  const [phase, setPhase] = useState<Phase>("idle");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [remainingMs, setRemainingMs] = useState(WAIT_MS);
  const [stableSince, setStableSince] = useState<number | null>(null);
  const fingersRef = useRef<Finger[]>([]);

  const createFinger = (id: number, x: number, y: number, previous: Finger[]): Finger => {
    const existing = previous.find((finger) => finger.id === id);
    const usedColors = new Set(previous.filter((finger) => finger.id !== id).map((finger) => finger.color));
    return {
      id,
      x,
      y,
      color: existing?.color ?? COLORS.find((candidate) => !usedColors.has(candidate)) ?? COLORS[id % COLORS.length],
    };
  };

  const updateFingers = (next: Finger[], resetCountdown: boolean) => {
    fingersRef.current = next;
    setFingers(next);
    if (next.length < 2) {
      setStableSince(null);
      setPhase("idle");
      setRemainingMs(WAIT_MS);
      setSelectedId(null);
    } else if (resetCountdown) {
      setStableSince(Date.now());
      setPhase("waiting");
      setRemainingMs(WAIT_MS);
      setSelectedId(null);
    }
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const previous = fingersRef.current;
    const next = [...previous.filter((finger) => finger.id !== event.pointerId), createFinger(event.pointerId, event.clientX, event.clientY, previous)];
    updateFingers(next, next.length !== previous.length);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    const next = fingersRef.current.map((finger) => finger.id === event.pointerId ? { ...finger, x: event.clientX, y: event.clientY } : finger);
    updateFingers(next, false);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    const next = fingersRef.current.filter((finger) => finger.id !== event.pointerId);
    updateFingers(next, next.length !== fingersRef.current.length);
  };

  const handlePointerCancel = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    const next = fingersRef.current.filter((finger) => finger.id !== event.pointerId);
    updateFingers(next, next.length !== fingersRef.current.length);
  };

  useEffect(() => {
    if (phase !== "waiting" || !stableSince || fingers.length < 2) return;
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - stableSince;
      setRemainingMs(Math.max(0, WAIT_MS - elapsed));
    }, 40);
    const trigger = window.setTimeout(() => {
      const currentFingers = fingersRef.current;
      if (currentFingers.length < 2) return;
      const winner = currentFingers[Math.floor(Math.random() * currentFingers.length)];
      setSelectedId(winner.id);
      setPhase("selected");
      setRemainingMs(0);
    }, WAIT_MS);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(trigger);
    };
  }, [fingers.length, phase, stableSince]);

  const resetGame = () => updateFingers([], true);

  return (
    <Box
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      sx={{
        width: "100vw",
        height: "100dvh",
        overflow: "hidden",
        position: "relative",
        touchAction: "none",
        userSelect: "none",
        background: "radial-gradient(circle at 50% 42%, #1e293b 0%, #0f172a 58%, #020617 100%)",
      }}
    >
      <Box sx={{ position: "absolute", top: 0, left: 0, right: 0, p: 2.5, display: "flex", justifyContent: "space-between", alignItems: "center", pointerEvents: "none" }}>
        <Button
          onPointerDown={(event) => event.stopPropagation()}
          onClick={() => router.push("/mini-games")}
          startIcon={<ArrowBack />}
          sx={{ pointerEvents: "auto", color: "#cbd5e1", minWidth: 0, px: 1, "&:hover": { backgroundColor: "rgba(255,255,255,.08)" } }}
        >
          กลับ
        </Button>
        <Typography sx={{ color: "#f8fafc", fontWeight: 800, letterSpacing: 1 }}>FINGER ROULETTE</Typography>
        <Typography sx={{ color: "#94a3b8", fontSize: 13 }}>{fingers.length} นิ้ว</Typography>
      </Box>

      <Box sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", pointerEvents: "none", textAlign: "center", px: 3 }}>
        <Box sx={{ opacity: fingers.length === 0 ? 1 : 0, transition: "opacity .3s ease" }}>
          <Typography sx={{ color: "#f8fafc", fontSize: { xs: 24, sm: 32 }, fontWeight: 800 }}>วางนิ้วบนหน้าจอพร้อมกัน</Typography>
          <Typography sx={{ color: "#94a3b8", mt: 1 }}>อย่างน้อย 2 นิ้ว เพื่อเริ่มสุ่ม</Typography>
        </Box>
      </Box>

      {phase === "waiting" && (
        <Box sx={{ position: "absolute", top: 70, left: 0, right: 0, textAlign: "center", pointerEvents: "none" }}>
          <Typography sx={{ color: "#fbbf24", fontWeight: 800 }}>อย่าขยับนิ้ว... {(remainingMs / 1000).toFixed(1)}</Typography>
        </Box>
      )}

      {phase === "selected" && (
        <Box sx={{ position: "absolute", top: 70, left: 0, right: 0, textAlign: "center", pointerEvents: "none" }}>
          <Typography sx={{ color: "#fb7185", fontSize: 25, fontWeight: 900 }}>โดนเลือกแล้ว! ดื่ม 1 อึก</Typography>
          <Typography sx={{ color: "#cbd5e1", mt: 0.5 }}>เอานิ้วออก แล้วเริ่มรอบใหม่ได้เลย</Typography>
        </Box>
      )}

      {fingers.map((finger) => {
        const isSelected = selectedId === finger.id;
        return (
          <Box key={finger.id} sx={{ position: "absolute", left: finger.x, top: finger.y, width: 92, height: 92, transform: "translate(-50%, -50%)", pointerEvents: "none", opacity: phase === "selected" && !isSelected ? 0.14 : 1, transition: "opacity .7s ease" }}>
            <Box sx={{ width: "100%", height: "100%", borderRadius: "50%", border: `4px solid ${isSelected ? "#fb7185" : finger.color}`, boxShadow: `0 0 18px ${isSelected ? "#fb7185" : finger.color}, inset 0 0 18px ${isSelected ? "#fb7185" : finger.color}`, animation: isSelected ? "shockwave 1s ease-out infinite" : "pulse 1.25s ease-in-out infinite" }} />
            {isSelected && <Box sx={{ position: "absolute", inset: -22, borderRadius: "50%", border: "3px solid #fb7185", animation: "shockwave 1s ease-out infinite" }} />}
          </Box>
        );
      })}

      {phase === "selected" && <Button variant="contained" onClick={resetGame} sx={{ position: "absolute", bottom: 28, left: "50%", transform: "translateX(-50%)", px: 4, borderRadius: 2, backgroundColor: "#f43f5e", fontWeight: 800, "&:hover": { backgroundColor: "#e11d48" } }}>เริ่มรอบใหม่</Button>}

      <style>{`@keyframes pulse { 0%,100% { transform: scale(.92); opacity: .78; } 50% { transform: scale(1.08); opacity: 1; } } @keyframes shockwave { 0% { transform: scale(.72); opacity: 1; } 100% { transform: scale(1.5); opacity: 0; } }`}</style>
    </Box>
  );
}
