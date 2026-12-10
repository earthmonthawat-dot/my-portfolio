"use client";

import { createContext, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { isVisitorId, normalizeVisitorName, type VisitorProfile } from "@/lib/visitor-profile";

const profileContext = createContext<VisitorProfile | null>(null);
const changeNameContext = createContext<() => void>(() => {});
const idKey = "portfolio-visitor-id";
const nameKey = "portfolio-visitor-name";

export function useVisitorName() {
  return useContext(profileContext)?.name ?? "";
}

export function useChangeVisitorName() {
  return useContext(changeNameContext);
}

function readProfile(): VisitorProfile | null {
  try {
    const visitorId = localStorage.getItem(idKey);
    const name = normalizeVisitorName(localStorage.getItem(nameKey));
    return isVisitorId(visitorId) && name ? { visitorId, name } : null;
  } catch {
    return null;
  }
}

function saveProfile(name: string): VisitorProfile {
  const randomId = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  try {
    const existing = localStorage.getItem(idKey);
    const visitorId = isVisitorId(existing) ? existing : randomId;
    localStorage.setItem(idKey, visitorId);
    localStorage.setItem(nameKey, name);
    return { visitorId, name };
  } catch {
    return { visitorId: randomId, name };
  }
}

export default function VisitorGate({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [profile, setProfile] = useState<VisitorProfile | null | undefined>(undefined);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setProfile(readProfile()));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!profile || !path || lastPath.current === path) return;
    lastPath.current = path;
    void fetch("/api/visits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...profile, path }),
      keepalive: true,
    }).catch(() => {});
  }, [path, profile]);

  function enter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = normalizeVisitorName(name);
    if (!cleanName) {
      setError("กรอกชื่อ 1–24 ตัวอักษร");
      return;
    }
    setProfile(saveProfile(cleanName));
  }

  function changeName() {
    setName(profile?.name ?? "");
    setError("");
    lastPath.current = null;
    setProfile(null);
  }

  if (profile) {
    return (
      <profileContext.Provider value={profile}>
        <changeNameContext.Provider value={changeName}>{children}</changeNameContext.Provider>
      </profileContext.Provider>
    );
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[var(--background)] p-5 text-[var(--foreground)]">
      {profile === undefined ? <p role="status">กำลังเปิดเว็บไซต์…</p> : (
        <form onSubmit={enter} className="grid w-full max-w-md gap-5 rounded-3xl border border-[var(--border)] bg-[var(--surface-raised)] p-6 sm:p-8">
          <h1 className="text-3xl font-black">กรอกชื่อก่อนเข้าเว็บ</h1>
          <label className="grid gap-2 font-semibold">
            ชื่อที่ใช้แสดง
            <input value={name} onChange={(event) => setName(event.target.value)} required maxLength={24}
              className="rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3" />
          </label>
          {error && <p role="alert" className="text-sm text-[var(--error)]">{error}</p>}
          <button className="rounded-xl bg-[var(--accent)] px-4 py-3 font-bold text-white">เข้าเว็บไซต์</button>
        </form>
      )}
    </main>
  );
}
