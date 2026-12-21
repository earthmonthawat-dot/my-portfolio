"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import LocalBarIcon from "@mui/icons-material/LocalBar";
import QrCodeIcon from "@mui/icons-material/QrCode";
import QRCode from "qrcode";
import Crown from "@mui/icons-material/WorkspacePremium";
import { authorization } from "@/lib/session";
import { useAccount,useVisitorName } from "@/components/atoms/VisitorGate";

import { CARD_EFFECTS, SUIT_COLORS, SUIT_SYMBOLS, type RulePreset } from "@/lib/drunk-deck";
import { maxHandSize, ROOM_CODE, type RoomAction, type RoomResponse, type RoomSession, type RoomView } from "@/lib/drunk-deck-room";
import { miniGames } from "@/modules/mini-games";
import styles from "./drinking-game.module.css";
import roomStyles from "./online.module.css";

type DealProgress = { dealRevision: number; openedCount: number };

const LAST_ROOM = "drunk-deck:last-online-room";
const seatKey = (code: string) => `drunk-deck:seat:${code}`;
const normalizeCode = (code: string) => code.trim().toUpperCase();

function readSeat(code: string): RoomSession | null {
  try {
    const savedCode = code || localStorage.getItem(LAST_ROOM) || "";
    if (!ROOM_CODE.test(savedCode)) return null;
    const token = localStorage.getItem(seatKey(savedCode));
    return token ? { code: savedCode, token } : null;
  } catch {
    return null;
  }
}

function saveSeat(session: RoomSession) {
  try {
    localStorage.setItem(seatKey(session.code), session.token);
    localStorage.setItem(LAST_ROOM, session.code);
  } catch {
    // The current connection still works when browser storage is disabled.
  }
}

function forgetSeat(code: string) {
  try {
    localStorage.removeItem(seatKey(code));
    if (localStorage.getItem(LAST_ROOM) === code) localStorage.removeItem(LAST_ROOM);
  } catch {
    // Browser storage may be unavailable.
  }
}

function roomPath(code: string) {
  return `/drinking-game/online?room=${code}`;
}

class RoomRequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function requestRoom(body: object, signal?: AbortSignal): Promise<RoomResponse> {
  const timeout = AbortSignal.timeout(7000);
  const response = await fetch("/api/drunk-deck/room", {
    method: "POST", headers: { "Content-Type": "application/json", ...await authorization() },
    body: JSON.stringify(body), cache: "no-store",
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new RoomRequestError(data.error || "เชื่อมต่อห้องไม่สำเร็จ", response.status);
  }
  return response.json();
}

function message(error: unknown) {
  return error instanceof RoomRequestError ? error.message : "เชื่อมต่อไม่ได้ กำลังรอให้เครือข่ายกลับมา";
}

function RoomInviteQr({ code }: { code: string }) {
  const [inviteUrl, setInviteUrl] = useState("");
  const [image, setImage] = useState("");
  const [failed, setFailed] = useState(false);

  async function openInvite() {
    const url = new URL(roomPath(code), window.location.origin).href;
    setInviteUrl(url);
    setImage("");
    setFailed(false);
    try {
      setImage(await QRCode.toDataURL(url, { width: 320, margin: 4, errorCorrectionLevel: "M" }));
    } catch {
      setFailed(true);
    }
  }

  const close = () => setInviteUrl("");

  return (
    <>
      <Button startIcon={<QrCodeIcon />} onClick={() => void openInvite()}>QR Code</Button>
      <Dialog open={Boolean(inviteUrl)} onClose={close} aria-labelledby="room-qr-title" maxWidth="xs" fullWidth>
        <DialogTitle id="room-qr-title">QR Code เข้าห้อง {code}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ alignItems: "center" }}>
            <Typography align="center">ใช้กล้องมือถือสแกนเพื่อเข้าห้อง</Typography>
            {image ? (
              <Image
                src={image} alt={`QR Code เข้าห้อง ${code}`} width={320} height={320} unoptimized
                style={{ display: "block", maxWidth: "100%", height: "auto", background: "#fff", borderRadius: 12 }}
              />
            ) : (
              <Typography role="status" align="center">
                {failed ? "สร้าง QR Code ไม่สำเร็จ ใช้ลิงก์ด้านล่างเพื่อเข้าห้องได้" : "กำลังสร้าง QR Code…"}
              </Typography>
            )}
            <TextField
              label="ลิงก์เข้าห้อง" value={inviteUrl} size="small" fullWidth
              slotProps={{ input: { readOnly: true } }}
              onFocus={(event) => event.target.select()}
            />
          </Stack>
        </DialogContent>
        <DialogActions><Button onClick={close}>ปิด</Button></DialogActions>
      </Dialog>
    </>
  );
}

export default function DrunkDeckOnline({ initialCode }: { initialCode: string }) {

  const visitorName = useVisitorName();
  const {user}=useAccount();
  const [roomCode, setRoomCode] = useState(normalizeCode(initialCode));
  const [name, setName] = useState(visitorName);
  const [session, setSession] = useState<RoomSession | null>(null);
  const [view, setView] = useState<RoomView | null>(null);
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(true);
  const [busy, setBusy] = useState(false);
  const [gameMode, setGameMode] = useState<RoomView["gameMode"]>("full-deck");
  const [handSize, setHandSize] = useState(1);
  const [preset, setPreset] = useState<RulePreset>("drinking");
  const [copied, setCopied] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const inFlight = useRef(false);
  const progress = useRef<DealProgress | null>(null);

  useEffect(() => {
    let alive = true;
    queueMicrotask(() => {
      if (!alive) return;
      const saved = readSeat(normalizeCode(initialCode));
      if (saved) setSession(saved);
    });
    return () => { alive = false; };
  }, [initialCode]);

  useEffect(() => {
    if (!session) return;
    const roomSession = session;
    const abort = new AbortController();
    let timeout: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const { view: next } = await requestRoom({ action: "state", ...roomSession, ...progress.current }, abort.signal);
        if (abort.signal.aborted) return;
        setConnected(true);
        setView((previous) => previous?.code === next.code && previous.revision >= next.revision ? previous : next);
      } catch (failure) {
        if (abort.signal.aborted) return;
        if (failure instanceof RoomRequestError && [403, 404].includes(failure.status)) {
          forgetSeat(roomSession.code);
          setSession(null);
          setView(null);
          setError(failure.message);
          return;
        }
        setConnected(false);
      }
      timeout = setTimeout(poll, 850);
    }
    void poll();
    return () => { abort.abort(); clearTimeout(timeout); };
  }, [session]);

  async function enter(action: "create" | "join", event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (inFlight.current) return;
    setError("");
    if (action === "join") {
      const existing = readSeat(normalizeCode(roomCode));
      if (existing) {
        setSession(existing);
        window.history.replaceState(null, "", roomPath(existing.code));
        return;
      }
    }
    inFlight.current = true;
    setBusy(true);
    try {
      const data = await requestRoom({ action, name, code: normalizeCode(roomCode) });
      if (!data.session) return;
      saveSeat(data.session);
      setSession(data.session);
      setView(data.view);
      setConnected(true);
      window.history.replaceState(null, "", roomPath(data.session.code));
    } catch (failure) {
      setError(message(failure));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function send(action: RoomAction) {
    if (!session || !view || inFlight.current || !connected) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      const { view: next } = await requestRoom({ ...action, ...session, revision: view.revision, dealRevision: view.dealRevision });
      setView((previous) => previous && previous.revision > next.revision ? previous : next);
    } catch (failure) {
      setError(message(failure));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function copyInvite(code: string) {
    const link = new URL(roomPath(code), window.location.origin).href;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setError("คัดลอกลิงก์อัตโนมัติไม่ได้ ใช้ลิงก์ห้องหรือส่งรหัสให้เพื่อนได้");
    }
  }

  function switchRoom() {
    try {
      localStorage.removeItem(LAST_ROOM);
    } catch {
      // The seat can still be read by room code if browser storage is available.
    }
    setSession(null);
    setView(null);
    setRoomCode("");
    setCopied(false);
    setHistoryOpen(false);
    setError("");
    window.history.replaceState(null, "", "/drinking-game/online");
  }

  const me = view?.players.find((player) => player.id === view.playerId);
  const active = view?.players.find((player) => player.id === view.activeId);
  const isHost = view?.hostId === view?.playerId;
  const myTurn = view?.activeId === view?.playerId;
  const limit = maxHandSize(view?.players.length ?? 1);
  const count = Math.min(handSize, limit);
  const locked = busy || !connected;

  return (
    <div className={roomStyles.felt}>
      <Box component="main" className={roomStyles.room}>
        <Stack spacing={2}>
          <header className={roomStyles.top}>
            <h1><span aria-hidden="true">♠</span> Drunk Deck</h1>
            <nav>
              {session && <Button disabled={busy} onClick={switchRoom}>เปลี่ยนห้อง</Button>}
              <Button component={Link} href="/drinking-game">เล่นเครื่องเดียว</Button>
            </nav>
          </header>

          {error && <Alert severity="error" onClose={() => setError("")}>{error}</Alert>}
          {session && !connected && <Alert severity="warning">การเชื่อมต่อขาดหาย กำลังกลับเข้าห้องเดิม…</Alert>}

          {!session && (
            <Paper className={roomStyles.panel} component="form" onSubmit={(event) => void enter("join", event)}>
              <Stack spacing={2}>
                <div className={roomStyles.intro}>
                  <div aria-hidden="true"><b>♣</b><b>♥</b><b>♠</b></div>
                  <h2>Drunk Deck ออนไลน์</h2>
                </div>
                <TextField label="ชื่อเล่น" value={name} onChange={(event) => setName(event.target.value)}
                  slotProps={{ htmlInput: { maxLength: 24 } }} />
                <TextField label="รหัสห้อง" value={roomCode}
                  onChange={(event) => setRoomCode(normalizeCode(event.target.value).slice(0, 6))}
                  slotProps={{ htmlInput: { maxLength: 6, autoCapitalize: "characters" } }} />
                <Stack direction="row" sx={{ gap: 1, flexWrap: "wrap", "& > *": { flex: 1 } }}>
                  <Button type="submit" variant="contained" disabled={busy || !ROOM_CODE.test(roomCode)}>เข้าห้อง</Button>
                  {user?<Button variant="outlined" disabled={busy || !name.trim()} onClick={() => void enter("create")}>สร้างห้อง</Button>:<Link href="/account">เข้าสู่ระบบเพื่อสร้างห้อง</Link>}
                </Stack>
              </Stack>
            </Paper>
          )}

          {session && !view && (
            <Stack sx={{ alignItems: "flex-start", gap: 1 }}>
              <Typography role="status">กำลังเข้าห้อง {session.code}…</Typography>
              <Button component={Link} href="/drinking-game">กลับหน้าเกม</Button>
            </Stack>
          )}

          {view && (
            <>
              <section className={roomStyles.seats}>
                <div className={roomStyles.invite}>
                  <h2>ห้อง <a href={roomPath(view.code)} aria-label="ลิงก์ห้อง" className={roomStyles.code}>{view.code}</a></h2>
                  {view.phase === "lobby" && <>
                    <Button onClick={() => void copyInvite(view.code)}>{copied ? "คัดลอกแล้ว" : "คัดลอกลิงก์เชิญ"}</Button>
                    <RoomInviteQr key={view.code} code={view.code} />
                  </>}
                </div>
                <ul aria-label="ผู้เล่นในห้อง">
                  {view.players.map((player, index) => (
                    <li key={player.id} data-me={player.id === view.playerId}
                      data-active={view.gameMode !== "deal" && player.id === view.activeId && view.phase !== "lobby" && view.phase !== "finished"}>
                      <div aria-hidden="true">{index + 1}</div>
                      <span>{player.name}</span>
                      <small>{player.id === view.playerId && "คุณ "}{player.id === view.hostId && <><Crown />โฮสต์</>}</small>
                      {isHost && view.phase === "private" && view.hands && (
                        <span className={roomStyles.progress} aria-live="polite"
                          data-done={view.openedCounts?.[player.id] === view.hands[view.playerId].length}>
                          เปิด {view.openedCounts?.[player.id] ?? 0}/{view.hands[view.playerId].length} ใบ
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </section>

              {view.phase === "lobby" ? (
                <Paper className={roomStyles.panel}>
                  <Stack spacing={2}>
                    <Typography variant="h6" component="h2">ห้องพัก · {view.players.length} คน</Typography>
                    {isHost ? (
                      <>
                        <TextField select label="รูปแบบเกม" value={gameMode} onChange={(event) => setGameMode(event.target.value as RoomView["gameMode"])}>
                          <MenuItem value="deal">แจกไพ่ส่วนตัว · 52 ใบ</MenuItem>
                          <MenuItem value="full-deck">จั่วจนหมดสำรับ</MenuItem>
                          <MenuItem value="kings-cup">King’s Cup · จบที่ K ใบที่ 4</MenuItem>
                        </TextField>
                        {gameMode === "deal" ? (
                          <TextField select label="จำนวนไพ่ต่อคน" value={count}
                            helperText="ไพ่ปกติ ไม่มีเอฟเฟกต์ · เห็นเฉพาะไพ่ตัวเองจนกว่าโฮสต์จะเฉลย"
                            onChange={event => setHandSize(Number(event.target.value))}>
                            {Array.from({ length: limit }, (_, i) => <MenuItem key={i} value={i + 1}>{i + 1} ใบ</MenuItem>)}
                          </TextField>
                        ) : <TextField select label="ชุดกติกา" value={preset} onChange={(event) => setPreset(event.target.value as RulePreset)}>
                          <MenuItem value="drinking">กฎเน้นดื่ม</MenuItem>
                          <MenuItem value="standard">กฎมาตรฐาน</MenuItem>
                        </TextField>}
                        {view.players.length < 2 && <Typography color="text.secondary">รอเพื่อนเข้าห้องอย่างน้อย 1 คน</Typography>}
                        <Button variant="contained" disabled={locked || view.players.length < 2}
                          onClick={() => void send(gameMode === "deal" ? { action: "deal", count } : { action: "start", gameMode, preset })}>
                          {gameMode === "deal" ? "แจกไพ่" : "เริ่มเกม"}</Button>
                      </>
                    ) : <Typography>รอคนเปิดห้องเริ่มเกม</Typography>}
                  </Stack>
                </Paper>
              ) : view.hands ? (
                <Paper className={roomStyles.table} data-private={view.phase === "private"}>
                  <Stack spacing={2} sx={{ alignItems: "center" }}>
                    <Typography variant="h5" component="h2" role="status">
                      {view.phase === "private" ? "ไพ่ของคุณ" : "เฉลยไพ่ทุกคน"}
                    </Typography>
                    {view.players.map(player => {
                      const cards = view.hands?.[player.id];
                      if (!cards) return null;
                      return (
                        <Stack key={player.id} spacing={1} sx={{ alignItems: "center", width: "100%" }}>
                          {view.phase === "revealed" && <Typography sx={{ fontWeight: 700 }}>{player.name}{player.id === view.playerId && " (คุณ)"}</Typography>}
                          <DealHand key={view.dealRevision ?? view.revision} cards={cards} playerId={player.id}
                            progressRef={progress} revision={view.dealRevision ?? view.revision} revealed={view.phase === "revealed"} />
                        </Stack>
                      );
                    })}
                    {view.phase === "private" ? (
                      <>
                        <small>มีเพียงคุณที่เห็นไพ่จนกว่าโฮสต์จะเฉลย</small>
                        {isHost && <Button variant="contained" disabled={locked} onClick={() => void send({ action: "reveal" })}>เฉลยไพ่ทุกคน</Button>}
                      </>
                    ) : isHost ? (
                      <>
                        <Button variant="contained" disabled={locked}
                          onClick={() => void send({ action: "deal", count: view.hands![view.playerId].length })}>สับและแจกใหม่</Button>
                        <Button disabled={locked} onClick={() => void send({ action: "reset" })}>กลับห้องพัก</Button>
                      </>
                    ) : <Typography>รอโฮสต์เริ่มรอบใหม่</Typography>}
                  </Stack>
                </Paper>
              ) : (
                <Stack spacing={2}>
                  {view.phase !== "finished" && (
                    <Typography align="center" role="status">
                      ถึงตาของ <strong>{active?.name}</strong> · เหลือ {view.remaining} ใบ
                      {view.gameMode === "kings-cup" && ` · K ${view.kings}/4`}
                    </Typography>
                  )}

                  {view.phase === "handoff" && (
                    <button type="button" className={`${styles.drawCardFace} ${roomStyles.card} ${roomStyles.waitingCard}`}
                      disabled={!myTurn || locked} onClick={() => void send({ action: "draw" })}>
                      <LocalBarIcon sx={{ color: "#c92976", fontSize: "3rem" }} />
                      <strong>{active?.name}</strong>
                      <span>{myTurn ? "จั่วไพ่" : "รอผู้เล่นคนนี้จั่วไพ่"}</span>
                    </button>
                  )}

                  {view.phase === "card" && view.card && (
                    <OnlineCard key={view.card.id} view={view} canPlay={myTurn && !locked} send={send} />
                  )}

                  {view.phase === "mini-game" && view.miniGame && (
                    <Paper className={roomStyles.panel}>
                      <Stack spacing={1.5}>
                        <Typography variant="h6" component="h2">{view.miniGame.title}</Typography>
                        <Typography>{view.miniGame.rules}</Typography>
                        {myTurn && <Button variant="contained" disabled={locked}
                          onClick={() => void send({ action: "finish-mini-game" })}>จบมินิเกม</Button>}
                      </Stack>
                    </Paper>
                  )}

                  {view.phase === "finished" && (
                    <Paper className={roomStyles.panel}>
                      <Stack spacing={1.5}>
                        <Typography variant="h5" component="h2">สรุปรอบ · {view.history.length} ใบ</Typography>
                        <Typography>{view.gameMode === "kings-cup"
                          ? `${view.history[0]?.drawnBy} จั่ว K ใบที่สี่` : "จั่วครบทั้งสำรับแล้ว"}</Typography>
                        {view.players.map((player) => (
                          <Typography key={player.id}>{player.name} · {view.history.filter((card) => card.drawnBy === player.name).length} ใบ</Typography>
                        ))}
                        {isHost && <Button variant="contained" disabled={locked}
                          onClick={() => void send({ action: "reset" })}>กลับห้องพักเพื่อเริ่มรอบใหม่</Button>}
                      </Stack>
                    </Paper>
                  )}

                  <Paper className={roomStyles.panel}>
                    <Stack spacing={1}>
                      {Boolean(me?.angels) && view.phase !== "finished" && (
                        <Button disabled={locked} onClick={() => void send({ action: "use-angel" })}>ใช้การ์ดนางฟ้า ({me?.angels})</Button>
                      )}
                      {view.questionMaster && <Typography>Question Master · {view.questionMaster}</Typography>}
                      {view.buddies.map(({ player, mate }) => <Typography key={player}>บัดดี้ · {player} กับ {mate}</Typography>)}
                      {view.rules.map((rule, index) => <Typography key={index}>{rule}</Typography>)}
                      <Button aria-expanded={historyOpen} onClick={() => setHistoryOpen(!historyOpen)}>
                        {historyOpen ? "ซ่อนประวัติ" : "ดูประวัติ"} ({view.history.length} ใบ)
                      </Button>
                      {historyOpen && (
                        <ol className={roomStyles.history}>
                          {view.history.map((card) => <li key={card.id}>{SUIT_SYMBOLS[card.suit]} {card.ruleTitle} · {card.drawnBy}</li>)}
                        </ol>
                      )}
                    </Stack>
                  </Paper>
                </Stack>
              )}
            </>
          )}
        </Stack>
      </Box>
    </div>
  );
}

function DealHand({ cards, playerId, revision, revealed, progressRef }: {
  progressRef: React.RefObject<DealProgress | null>;
  cards: NonNullable<RoomView["hands"]>[string];
  playerId: string;
  revision: number;
  revealed: boolean;
}) {
  const storageKey = `drunk-deck:opened:${playerId}`;
  // Keep the local flip mask tied to the deal, independent of progress updates.
  const [opened, setOpened] = useState<number>(() => {
    if (revealed) return 0;
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      return saved?.revision === revision ? saved.mask : 0;
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    if (revealed) return;
    const openedCount = cards.filter((_, i) => opened & (1 << i)).length;
    progressRef.current = { dealRevision: revision, openedCount };
    return () => { progressRef.current = null; };
  }, [opened, cards, revision, revealed, progressRef]);

  function flip(bit: number) {
    const mask = opened | bit;
    setOpened(mask);
    try {
      localStorage.setItem(storageKey, JSON.stringify({ revision, mask }));
    } catch {
      // Keep playing even when browser storage is unavailable.
    }
  }

  return (
    <>
      <div className={roomStyles.hand}>
        {cards.map(({ rank, suit }, index) => {
          const bit = 1 << index;
          if (!revealed && !(opened & bit)) {
            return (
              <button key={index} type="button" aria-label={`เปิดไพ่ใบที่ ${index + 1}`}
                className={`${roomStyles.playingCard} ${roomStyles.faceDown}`} onClick={() => flip(bit)}>
                <LocalBarIcon aria-hidden="true" />
              </button>
            );
          }
          return (
            <div key={index} className={roomStyles.playingCard} data-flipped={!revealed}
              style={{ color: suit === "hearts" || suit === "diamonds" ? "#c02e44" : "#182338" }}>
              <span>{rank}</span><strong>{SUIT_SYMBOLS[suit]}</strong><span aria-hidden>{rank}</span>
            </div>
          );
        })}
      </div>
      {!revealed && <Typography variant="body2" role="status">
        {opened === (1 << cards.length) - 1 ? "เปิดครบทุกใบแล้ว" : "แตะไพ่เพื่อเปิดดูทีละใบ"}
      </Typography>}
    </>
  );
}

function OnlineCard({ view, canPlay, send }: {
  view: RoomView;
  canPlay: boolean;
  send: (action: RoomAction) => Promise<void>;
}) {
  const [mateId, setMateId] = useState("");
  const [rule, setRule] = useState("");
  const [game, setGame] = useState("");
  const card = view.card;
  if (!card) return null;
  const suit = SUIT_SYMBOLS[card.suit];
  const miniGame = miniGames.find((item) => item.id === game);
  const needsMate = card.effect === "mate" && !mateId;
  const effects = card.effect !== "none" ? CARD_EFFECTS[card.effect].label : "";
  const canComplete = canPlay && !needsMate;
  const complete = () => {
    if (!canComplete) return;
    void send({
      action: "complete", mateId, rule,
      miniGame: miniGame && { title: miniGame.title, rules: miniGame.rules },
    });
  };

  return (
    <Paper component="article" className={`${roomStyles.card} ${roomStyles.revealed}`}
      data-interactive={canComplete} onClick={complete} style={{ borderColor: SUIT_COLORS[card.suit] }}>
      {view.playerId === view.activeId && (
        <button type="button" className={roomStyles.advance} disabled={!canComplete}
          aria-label={miniGame ? "แตะไพ่เพื่อเปิดมินิเกม" : "แตะไพ่เพื่อจบแอคชั่น"} />
      )}
      <div className={roomStyles.index} style={{ color: SUIT_COLORS[card.suit] }}><span>{card.rank}</span><span>{suit}</span></div>
      <div className={roomStyles.rule}>
        <Typography variant="h6" component="h2" sx={{ fontWeight: 800 }}>{card.ruleTitle}</Typography>
        <Typography variant="body2">{card.ruleDesc}</Typography>
        {view.gameMode === "kings-cup" && view.kings === 4 && <Typography variant="body2">K ใบที่สี่ · จบรอบเมื่อทำแอคชั่นเสร็จ</Typography>}
      </div>
      <Stack className={roomStyles.cardFooter} spacing={0.75}>
        <Typography variant="caption" color="inherit">{card.drawnBy}{effects && ` · ${effects}`}</Typography>
        {view.playerId === view.activeId && (
          <>
            {card.effect === "mate" && (
              <TextField select size="small" label="เลือกบัดดี้" value={mateId}
                onClick={(event) => event.stopPropagation()} onChange={(event) => setMateId(event.target.value)}>
                {view.players.filter(({ id }) => id !== view.playerId)
                  .map((player) => <MenuItem key={player.id} value={player.id}>{player.name}</MenuItem>)}
              </TextField>
            )}
            {card.effect === "rule" && (
              <TextField size="small" label="ตั้งกฎประจำวง" value={rule} onChange={(event) => setRule(event.target.value)}
                onClick={(event) => event.stopPropagation()}
                slotProps={{ htmlInput: { maxLength: 160 } }} />
            )}
            {card.effect === "mini-game" && (
              <TextField select size="small" label="มินิเกม" value={game}
                onClick={(event) => event.stopPropagation()} onChange={(event) => setGame(event.target.value)}>
                <MenuItem value="">ข้ามมินิเกม</MenuItem>
                {miniGames.map((item) => <MenuItem key={item.id} value={item.id}>{item.title}</MenuItem>)}
              </TextField>
            )}
          </>
        )}
      </Stack>
    </Paper>
  );
}
