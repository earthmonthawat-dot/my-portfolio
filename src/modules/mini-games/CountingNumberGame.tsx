"use client";

import { useState } from "react";
import { ArrowLeft, Eye, Hash, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import React from "react";
import { Card, Row, Col, Input, Button, Tag, Typography, Statistic, Flex, Space, Alert } from "antd";
import { ArrowLeftOutlined, ReloadOutlined, EyeOutlined, PlusOutlined, UserOutlined, NumberOutlined } from "@ant-design/icons";

const { Title, Text, Paragraph } = Typography;
const defaultPlayers = ["ผู้เล่น 1", "ผู้เล่น 2", "ผู้เล่น 3"];

export default function CountingNumberGame() {
  const router = useRouter();
  const [target, setTarget] = useState(21);
  const [current, setCurrent] = useState(0);
  const [players, setPlayers] = useState(defaultPlayers);
  const [playerInput, setPlayerInput] = useState("");
  const [turn, setTurn] = useState(0);
  const [started, setStarted] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [loser, setLoser] = useState("");

  const reset = () => {
    setCurrent(0);
    setTurn(0);
    setStarted(false);
    setRevealed(false);
    setLoser("");
  };

  const addPlayer = () => {
    const name = playerInput.trim();
    if (!name || players.includes(name)) return;
    setPlayers((items) => [...items, name]);
    setPlayerInput("");
  };

  const count = (amount: number) => {
    if (!started || loser) return;
    const next = current + amount;
    setCurrent(next);
    if (next >= target) {
      setLoser(players[turn]);
      return;
    }
    setTurn((index) => (index + 1) % players.length);
  };

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#09090b", color: "#f8fafc", padding: "16px 24px" }}>
      {/* 🟢 HEADER */}
      <Flex justify="space-between" align="center" style={{ maxWidth: 1000, margin: "0 auto", paddingBottom: 16, borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
        <Button icon={<ArrowLeftOutlined />} type="text" style={{ color: "#cbd5e1" }} onClick={() => router.push("/mini-games")}>
          กลับ
        </Button>
        <Tag color="cyan" icon={<NumberOutlined />} style={{ padding: "4px 12px", fontSize: 12, borderRadius: 20 }}>
          COUNTING GAME
        </Tag>
        <Button icon={<ReloadOutlined />} type="text" style={{ color: "#cbd5e1" }} onClick={reset} title="รีเซ็ตเกม" />
      </Flex>

      {/* 🟡 TITLE SECTION */}
      <div style={{ textAlign: "center", margin: "32px auto", maxWidth: 800 }}>
        <Text style={{ color: "#f59e0b", letterSpacing: 2, fontWeight: 800, fontSize: 12, textTransform: "uppercase" }}>
          Mini game / quick party
        </Text>
        <Title level={1} style={{ color: "#fff", marginTop: 8, marginBottom: 8 }}>
          นับเลขไม่เกิน 3 ตัว
        </Title>
        <Paragraph style={{ color: "#94a3b8" }}>
          ตั้งเลขเป้าหมาย ผลัดกันนับครั้งละ 1 ถึง 3 ตัว ใครนับโดนเลขเป้าหมายต้องดื่ม
        </Paragraph>
      </div>

      {/* 🔵 MAIN CONTENT LAYOUT */}
      <Row gutter={[24, 24]} justify="center" style={{ maxWidth: 1000, margin: "0 auto" }}>
        {/* LEFT COLUMN: PLAYER & SETUP */}
        <Col xs={24} lg={10}>
          <Card
            style={{ backgroundColor: "#18181b", borderColor: "rgba(255,255,255,0.1)", borderRadius: 24 }}
            styles={{ body: { padding: 24 } }}
          >
            <Text type="secondary" style={{ color: "#22d3ee", fontWeight: "bold", textTransform: "uppercase" }}>
              Players
            </Text>

            <Space.Compact style={{ width: "100%", marginTop: 12 }}>
              <Input
                value={playerInput}
                onChange={(e) => setPlayerInput(e.target.value)}
                onPressEnter={addPlayer}
                placeholder="ชื่อผู้เล่น"
                size="large"
                style={{ backgroundColor: "rgba(255,255,255,0.05)", borderColor: "rgba(255,255,255,0.1)", color: "#fff" }}
              />
              <Button type="primary" size="large" onClick={addPlayer} icon={<PlusOutlined />} style={{ backgroundColor: "#22d3ee", color: "#09090b", fontWeight: "bold" }}>
                เพิ่ม
              </Button>
            </Space.Compact>

            <Flex wrap="wrap" gap="small" style={{ marginTop: 16 }}>
              {players.map((name) => (
                <Tag key={name} icon={<UserOutlined />} style={{ backgroundColor: "rgba(255,255,255,0.05)", borderColor: "rgba(255,255,255,0.1)", color: "#cbd5e1", borderRadius: 12, padding: "4px 10px" }}>
                  {name}
                </Tag>
              ))}
            </Flex>

            {!started && (
              <div style={{ marginTop: 24 }}>
                <Text style={{ color: "#cbd5e1", fontWeight: "bold" }}>เลขเป้าหมาย</Text>
                <Input
                  type="number"
                  min={3}
                  max={99}
                  value={target}
                  onChange={(e) => setTarget(Math.max(3, Math.min(99, Number(e.target.value) || 3)))}
                  size="large"
                  style={{ marginTop: 8, backgroundColor: "rgba(255,255,255,0.05)", borderColor: "rgba(255,255,255,0.1)", color: "#fff" }}
                />
                <Button
                  type="primary"
                  block
                  size="large"
                  disabled={players.length < 2}
                  onClick={() => setStarted(true)}
                  style={{ marginTop: 16, height: 48, fontWeight: 900, background: "linear-gradient(90deg, #fcd34d 0%, #f97316 100%)", borderColor: "transparent", color: "#09090b" }}
                >
                  เริ่มเกม
                </Button>
              </div>
            )}
          </Card>
        </Col>

        {/* RIGHT COLUMN: GAMEPLAY BOARD */}
        <Col xs={24} lg={14}>
          <Card
            style={{ backgroundColor: "#09090b", background: "linear-gradient(180deg, rgba(69,26,3,0.4) 0%, rgba(24,24,27,0.8) 100%)", borderColor: "rgba(252,211,77,0.2)", borderRadius: 24, textAlign: "center" }}
            styles={{ body: { padding: 32 } }}
          >
            <Text style={{ color: "#fcd34d", fontWeight: "bold", textTransform: "uppercase", letterSpacing: 2, fontSize: 12 }}>
              Current number
            </Text>

            <div style={{ fontSize: 96, fontWeight: 900, color: "#fcd34d", margin: "8px 0", lineHeight: 1 }}>
              {current}
            </div>

            <Text style={{ color: "#94a3b8" }}>
              {started ? `ตาของ ${players[turn]}` : "ตั้งเกมเพื่อเริ่มนับ"}
            </Text>

            {started && !loser && (
              <Row gutter={12} style={{ marginTop: 24 }}>
                {[1, 2, 3].map((amount) => (
                  <Col span={8} key={amount}>
                    <Button
                      block
                      size="large"
                      onClick={() => count(amount)}
                      style={{ height: 60, fontSize: 20, fontWeight: 900, backgroundColor: "rgba(255,255,255,0.05)", borderColor: "rgba(255,255,255,0.1)", color: "#fff" }}
                    >
                      +{amount}
                    </Button>
                  </Col>
                ))}
              </Row>
            )}

            {started && !revealed && !loser && (
              <Button type="link" icon={<EyeOutlined />} onClick={() => setRevealed(true)} style={{ marginTop: 20, color: "#94a3b8" }}>
                เปิดดูเลขเป้าหมาย
              </Button>
            )}

            {revealed && (
              <Text  style={{ marginTop: 20, color: "#fcd34d", fontWeight: "bold" }}>
                เลขเป้าหมาย: {target}
              </Text>
            )}

            {loser && (
              <Alert
                style={{ marginTop: 24, backgroundColor: "rgba(251,113,133,0.1)", borderColor: "rgba(251,113,133,0.3)", borderRadius: 16 }}
                message={<Text style={{ fontSize: 20, fontWeight: 900, color: "#fda4af" }}>{loser} โดนแล้ว! 🍺</Text>}
                description={<Text style={{ color: "#cbd5e1" }}>นับโดนเลขเป้าหมาย {target}</Text>}
                action={
                  <Button type="primary" danger onClick={reset} style={{ marginTop: 8 }}>
                    เริ่มรอบใหม่
                  </Button>
                }
              />
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
}
