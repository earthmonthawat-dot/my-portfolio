"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import styles from "./VisitorGate.module.css";
import { auth, authorization, accountRequest } from "@/lib/session";
import { isVisitorId } from "@/lib/visitor-profile";
import type { Profile } from "@/lib/account-server";
export type Account = Profile & { admin: boolean; cloud: boolean };
const context = createContext<{
  user: Account | null;
  error: string;
  guest: string;
}>({ user: null, error: "", guest: "Guest" });
export const useAccount = () => useContext(context);
export function useVisitorName() {
  const { user, guest } = useAccount();
  return user?.name ?? guest;
}
export default function VisitorGate({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<Account | null>(null);
  const [visitor, setVisitor] = useState("");
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let current = 0,
      active = true;
    const key = "portfolio-visitor-id";
    let id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("");
    try {
      const old = localStorage.getItem(key);
      if (isVisitorId(old)) id = old;
      else localStorage.setItem(key, id);
    } catch {}
    async function update(loggedIn: boolean) {
      const seq = ++current;
      try {
        const account = loggedIn
          ? await accountRequest({ action: "me" })
          : await accountRequest({ action: "me" }).catch(() => null);
        if (active && seq === current) {
          setUser(account);
          setError("");
        }
      } catch (e) {
        if (active && seq === current) {
          setUser(null);
          setError((e as Error).message);
        }
      } finally {
        if (active && seq === current) {
          setVisitor(id);
          setReady(true);
        }
      }
    }
    let cancel: () => void;
    try {
      const { data } = auth().onAuthStateChange((event, session) => {
        if (event === "SIGNED_OUT") setUser(null);
        // Let Supabase release its session lock before retrieving the token.
        setTimeout(() => {
          if (active) void update(!!session);
        }, 0);
      });
      cancel = () => data.subscription.unsubscribe();
    } catch {
      void update(false);
    }
    return () => {
      active = false;
      cancel?.();
    };
  }, []);
  const userId = user?.id;
  const guest = "Guest-" + visitor.slice(0, 6);
  useEffect(() => {
    if (!ready || !path) return;
    void (async () => {
      await fetch("/api/visits", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(userId ? await authorization() : {}),
        },
        body: JSON.stringify({ visitorId: visitor, path }),
        keepalive: true,
      });
    })().catch(() => {});
  }, [path, ready, visitor, userId]);
  const restricted = path !== "/" && path !== "/account";
  useEffect(() => {
    if (ready && restricted && !user) {
      const destination = path + location.search + location.hash;
      router.replace("/account?next=" + encodeURIComponent(destination));
    }
  }, [ready, restricted, user, path, router]);

  if ((!ready && path !== "/") || (restricted && !user)) {
    return (
      <main className={styles.page} role="status">
        <div className={styles.loading}>
          <span aria-hidden="true" />
          กำลังตรวจสอบบัญชี…
        </div>
      </main>
    );
  }
  return (
    <context.Provider value={{ user, error, guest }} key={user?.id ?? "guest"}>
      {children}
    </context.Provider>
  );
}
