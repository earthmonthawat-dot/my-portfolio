"use client";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ShieldCheck, UserRound, LogOut } from "lucide-react";
import SidebarLayout from "@/components/templates/SidebarLayout";
import { useAppTheme } from "@/theme/ThemeProvider";
import styles from "./account.module.css";
import { useEffect, useState } from "react";
import { useAccount, type Account } from "@/components/atoms/VisitorGate";
import { auth, accountRequest } from "@/lib/session";
const button =
  "rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-center font-semibold disabled:opacity-50";
const primary = styles.primary;
export default function AccountPage() {
  const { mode, toggleMode } = useAppTheme();
  return (
    <SidebarLayout mode={mode} onToggleMode={toggleMode}>
      <AccountContent />
    </SidebarLayout>
  );
}

function AccountContent() {
  const [inventory, showBills] = useState<{
    owner: string;
    rows: { id: number; restaurant: string; createdAt: string }[];
  } | null>(null);
  async function loadBills(owner: string) {
    showBills({
      owner,
      rows: await accountRequest({ action: "inventory", owner }),
    });
  }
  const { user, error } = useAccount();
  const [status, message] = useState(""),
    [busy, working] = useState(false),
    [username, setUsername] = useState("");
  const [members, setMembers] = useState<(Account & { suspended: boolean })[]>(
    [],
  );
  const [google, setGoogle] = useState(false);
  useEffect(() => {
    const search = new URLSearchParams(location.search);
    if (search.has("error") || location.hash.includes("error="))
      queueMicrotask(() => message("ยืนยันตัวตนไม่สำเร็จ กรุณาลองอีกครั้ง"));
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
      key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (url && key)
      void fetch(url + "/auth/v1/settings", { headers: { apikey: key } })
        .then((r) => r.json())
        .then((d) => setGoogle(!!d.external?.google))
        .catch(() => {});
  }, []);
  useEffect(() => {
    if (!user) return;
    const next = new URLSearchParams(location.search).get("next") || sessionStorage.getItem("portfolio-next");
    sessionStorage.removeItem("portfolio-next");
    if (next && next.startsWith("/") && !next.startsWith("//")) {
      const destination = new URL(next, location.origin);
      if (destination.origin === location.origin && destination.pathname !== "/account" && destination.pathname !== "/login")
        location.replace(destination.pathname + destination.search + destination.hash);
    }
  }, [user]);
  async function run(fn: () => Promise<void>) {
    working(true);
    message("");
    try {
      await fn();
    } catch (e) {
      message((e as Error).message);
    } finally {
      working(false);
    }
  }
  function enterGoogle() {
    return run(async () => {
      const redirectTo = location.origin + "/account";
      sessionStorage.setItem(
        "portfolio-next",
        new URLSearchParams(location.search).get("next") ?? "",
      );
      const result = await auth().signInWithOAuth({ provider: "google", options: { redirectTo } });
      if (result.error) throw result.error;
    });
  }
  async function guestRequest(action: "login" | "logout") {
    const response = await fetch("/api/account/guest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, name: username }),
    });
    if (!response.ok) throw Error((await response.json()).error);
  }
  async function enterGuest() {
    const { data } = await auth().getSession();
    if (data.session) {
      const result = await auth().signOut({ scope: "local" });
      if (result.error) throw result.error;
    }
    await guestRequest("login");
    location.reload();
  }
  async function logout() {
    await guestRequest("logout");
    const result = await auth().signOut({ scope: "local" });
    if (result.error) throw result.error;
    location.replace("/");
  }
  async function list() {
    setMembers(await accountRequest({ action: "members" }));
  }
  return (
    <div className={styles.page} style={{ minHeight: "calc(100svh - 116px)", padding: "12px 0" }}>
      <div className={styles.shell}>
        <section className={styles.card}>
          <div className={styles.icon}>{user ? <UserRound size={32}/> : <ShieldCheck size={36}/>}</div>
          <header className={styles.header}>
            {user && <span className={styles.role}>{user.admin ? "ADMIN" : user.provider === "guest" ? "GUEST" : "MEMBER"}</span>}
            <h1>{user?.name ?? "เข้าสู่ระบบ"}</h1>
            {!user && <p>เข้าสู่ระบบเพื่อใช้งานเมนูและฟีเจอร์ต่าง ๆ ของ MT Portfolio</p>}
          </header>
          {user ? (
            <>
              <div>
                {user.email || "Guest · บัญชีชั่วคราวในเบราว์เซอร์นี้"}
                <p className="text-xs text-[var(--muted)]">User ID {user.id}</p>
              </div>
              <p>
                {user.cloud
                  ? "ซิงก์บิลกับ Supabase"
                  : "บิลบันทึกที่เซิร์ฟเวอร์ทดสอบ ยังไม่ซิงก์กับคลาวด์"}
              </p>
              <Link href="/bill-splitter" className={button}>
                หารบิลและดูประวัติ
              </Link>
              {user.admin && (
                <>
                  <Link className={button} href="/visit-logs">
                    ประวัติการเข้าชม
                  </Link>
                  <button className={button} onClick={() => run(list)}>
                    จัดการสมาชิก
                  </button>
                </>
              )}
              {user.provider === "guest" && <button disabled={busy || !google} className={styles.google} onClick={enterGoogle}>
                <span className={styles.googleMark} aria-hidden="true">G</span> {google ? "เข้าสู่ระบบด้วย Google" : "Google ยังไม่เปิดให้บริการ"}
              </button>}
              <button className={primary} onClick={() => run(logout)}>
                <LogOut size={18}/> ออกจากระบบ
              </button>
            </>
          ) : (
            <>

              <button
                disabled={busy || !google}
                className={styles.google}
                onClick={enterGoogle}
              >
                <span className={styles.googleMark} aria-hidden="true">G</span> {google ? "เข้าสู่ระบบด้วย Google" : "Google ยังไม่เปิดให้บริการ"}
              </button>
              <div className={styles.divider}>หรือเข้าใช้งานแบบ Guest</div>
              <form
                className={styles.form}
                onSubmit={(e) => {
                  e.preventDefault();
                  void run(enterGuest);
                }}
              >
                <label htmlFor="login-username">Username</label>
                  <div className={styles.input}><UserRound size={19} aria-hidden="true"/>
                  <input
                    id="login-username"
                    required
                    autoComplete="username"
                    type="text"
                    maxLength={24}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="ชื่อที่ต้องการใช้"
                  />
                </div>
                <button className={primary} disabled={busy}>
                  เข้าใช้งานแบบ Guest <ArrowRight size={18}/>
                </button>
              </form>
              <Link className={styles.back} href="/">
                <ArrowLeft size={16}/> กลับหน้า Home
              </Link>
              {error && (
                <button onClick={() => run(logout)}>ออกจากบัญชีเดิม</button>
              )}
            </>
          )}
          <footer className="flex flex-wrap justify-center gap-4 text-xs">
            <a href="/privacy.html">นโยบายความเป็นส่วนตัว</a>
            <a href="/terms.html">ข้อกำหนดการใช้งาน</a>
          </footer>
          {(error || status) && <p className={styles.status} role="status">{status || error}</p>}
        </section>
        {user?.admin && members.length > 0 && (
          <section className="grid gap-3">
            <b>
              สมาชิก {members.length} คน · ระงับ{" "}
              {members.filter((m) => m.suspended).length} คน
            </b>
            {members.map((m) => (
              <article className={button + " grid gap-2 text-left"} key={m.id}>
                <p>
                  {m.name} · {m.email}
                </p>
                <small>
                  เข้าใช้ล่าสุด {new Date(m.lastLogin).toLocaleString("th-TH")}
                </small>
                <button
                  className={button}
                  disabled={busy}
                  onClick={() => run(() => loadBills(m.id))}
                >
                  จัดการประวัติบิล
                </button>
                {inventory?.owner === m.id && (
                  <>
                    <small>{inventory.rows.length} บิล</small>
                    {inventory.rows.map((b) => (
                      <div
                        key={b.id}
                        className="flex items-center justify-between gap-3"
                      >
                        <span>
                          {b.restaurant || "ไม่ระบุร้าน"} ·{" "}
                          {new Date(b.createdAt).toLocaleString("th-TH")}
                        </span>
                        <button
                          disabled={busy}
                          className={button}
                          onClick={() =>
                            run(async () => {
                              if (
                                !confirm(
                                  "ลบบิล " +
                                    b.restaurant +
                                    " ของ " +
                                    m.email +
                                    "?",
                                )
                              )
                                return;
                              await accountRequest({
                                action: "delete",
                                owner: m.id,
                                id: b.id,
                              });
                              await loadBills(m.id);
                            })
                          }
                        >
                          ลบ
                        </button>
                      </div>
                    ))}
                  </>
                )}
                {!m.admin && (
                  <button
                    disabled={busy}
                    className={button}
                    onClick={() =>
                      run(async () => {
                        if (!confirm("เปลี่ยนสถานะบัญชี " + m.email + "?")) return;
                        await accountRequest({
                          action: "status",
                          id: m.id,
                          suspended: !m.suspended,
                        });
                        await list();
                      })
                    }
                  >
                    {m.suspended ? "เปิดใช้งานอีกครั้ง" : "ระงับบัญชี"}
                  </button>
                )}
              </article>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
