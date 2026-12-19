import Link from "next/link";
import { ArrowLeft, ArrowRight, Infinity, Timer, UsersRound } from "lucide-react";
import styles from "./modes.module.css";

const modes = [
  {
    href: "/mini-games/number-guess",
    title: "เล่นต่อเนื่อง",
    icon: Infinity,
    gameRule: "ไม่จับเวลา",
    description: "ตั้งเลขลับ ผลัดกันทาย แล้วเฉลยเมื่อพร้อม เล่นได้เรื่อย ๆ",
    variant: styles.continuous,
  },
  {
    href: "/mini-games/number-guess/live",
    title: "ห้องสด 3 ข้อ",
    icon: Timer,
    gameRule: "แข่งจับเวลา",
    description: "โฮสต์เตรียม 3 โจทย์ แข่งทายให้ใกล้ที่สุด แล้วดูอันดับรวม",
    variant: styles.live,
  },
];

export default function NumberGuessModesPage() {
  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <nav className={styles.navigation} aria-label="เมนูเกม">
          <Link href="/" className={styles.back}>
            <ArrowLeft size={19} aria-hidden="true" /> หน้าแรก
          </Link>
          <span className={styles.roomLabel}>
            <UsersRound size={17} aria-hidden="true" /> Game Room
          </span>
        </nav>

        <header className={styles.header}>
          <div className={styles.heroIcon} aria-hidden="true">?</div>
          <h1>ทายเลขพร้อมกัน</h1>
          <p>เลือกโหมดแล้วชวนเพื่อนมาเล่นกัน</p>
        </header>

        <div className={styles.grid}>
          {modes.map((mode) => (
            <Link key={mode.href} href={mode.href} className={`${styles.card} ${mode.variant}`}>
              <div className={styles.cardVisual} aria-hidden="true">
                <div className={styles.iconTile}>
                  <mode.icon size={48} strokeWidth={2.5} />
                </div>
                <span className={styles.rule}>{mode.gameRule}</span>
              </div>
              <div className={styles.cardBody}>
                <h2>{mode.title}</h2>
                <p>{mode.description}</p>
                <span className={styles.play}>
                  เข้าเล่น <ArrowRight size={20} aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
