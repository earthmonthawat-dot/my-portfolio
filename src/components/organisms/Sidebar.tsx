"use client";

import React from "react";
import { LogOut } from "lucide-react";
import { auth } from "@/lib/session";
import { Button as MuiButton, Snackbar } from "@mui/material";
import { flushSync } from "react-dom";
import Link from "next/link";
import { useAccount } from "@/components/atoms/VisitorGate";

import { Box, Typography, Avatar, Divider, IconButton, Tooltip } from "@mui/material";
import { Button } from "antd";
import GitHubIcon from "@mui/icons-material/GitHub";
import LinkedInIcon from "@mui/icons-material/LinkedIn";
import EmailIcon from "@mui/icons-material/Email";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import DarkModeRoundedIcon from "@mui/icons-material/DarkModeRounded";
import LightModeRoundedIcon from "@mui/icons-material/LightModeRounded";
import SidebarMenu from "../molecules/SidebarMenu";
import { getThemeColors, type AppThemeMode } from "@/theme/theme";
import styles from "./sidebar.module.css";

interface SidebarProps {
  mode: AppThemeMode;
  onToggleMode: () => void;
  onThemeComplete?: () => void;
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
}

export default function Sidebar({ mode, onToggleMode, onThemeComplete, collapsed = false, onToggleCollapsed }: SidebarProps) {
  const [previousMode, setPreviousMode] = React.useState<AppThemeMode | null>(null);
  const buttonMode = previousMode ?? mode;
  const buttonPalette = getThemeColors(buttonMode);

  function changeTheme(button: HTMLElement) {
    if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onToggleMode();
      onThemeComplete?.();
      return;
    }

    const root = document.documentElement;
    if (root.classList.contains("theme-wipe")) return;

    const { left, top, width, height } = button.getBoundingClientRect();
    const enteringDark = mode === "light";
    const x = enteringDark ? window.innerWidth : left + width / 2;
    const y = enteringDark ? 0 : top + height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const circle = (size: number) => `circle(${size}px at ${x}px ${y}px)`;

    setPreviousMode(mode);
    root.classList.add("theme-wipe");
    const transition = document.startViewTransition(() => flushSync(onToggleMode));
    transition.ready.then(() => {
      root.animate(
        { clipPath: [circle(0), circle(radius)] },
        { pseudoElement: "::view-transition-new(root)", duration: 1200, easing: "cubic-bezier(.65,0,.35,1)" },
      );
    }).catch(() => {
      // A skipped transition still applies the new theme.
    });
    const cleanup = () => {
      root.classList.remove("theme-wipe");
      setPreviousMode(null);
      onThemeComplete?.();
    };
    transition.finished.then(cleanup, cleanup);
  }

  const palette = getThemeColors(mode);
  const [loggingOut, setLoggingOut] = React.useState(false);
  const [logoutFailed, setLogoutFailed] = React.useState(false);

  async function logout(event: React.MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutFailed(false);
    try {
      const response = await fetch("/api/account/guest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });
      if (!response.ok) throw Error("Guest logout failed");
      const { error } = await auth().signOut({ scope: "local" });
      if (error) throw error;
      window.location.replace("/");
    } catch {
      setLoggingOut(false);
      setLogoutFailed(true);
    }
  }

  const { user } = useAccount();
  const name = user?.name.trim() || "เข้าสู่ระบบ";
  const words = name.split(/\s+/);
  const initials = user
    ? [words[0], words.length > 1 ? words[words.length - 1] : ""]
        .map(word => Array.from(word)[0] ?? "")
        .join("").toUpperCase()
    : "MT";
  const role = user?.admin ? "Admin" : user?.provider === "guest" ? "Guest" : "Member";
  const canOpenLog = user?.admin;
  return (
    <Box
      className={styles.sidebar}
      data-mode={mode}
      sx={{
        width: collapsed ? 80 : 280,
        height: "100vh",
        backgroundColor: palette.paper,
        borderRight: `1px solid ${palette.border}`,
        display: "flex",
        flexDirection: "column",
        position: "fixed",
        left: 0,
        top: 0,
        zIndex: 1200,
      }}
    >
      <Tooltip title={collapsed ? "ขยาย sidebar" : "ย่อ sidebar"} placement="right">
        <IconButton
          className={styles.collapseButton}
          aria-label={collapsed ? "ขยาย sidebar" : "ย่อ sidebar"}
          onClick={onToggleCollapsed}
          sx={{ alignSelf: collapsed ? "center" : "flex-end", m: 1, color: palette.textSecondary }}
        >
          {collapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
        </IconButton>
      </Tooltip>

      {/* Profile Section */}
      <Box
        component={Link}
        href="/account"
        aria-label={user ? "บัญชีผู้ใช้ " + name : name}
        title={name}
        className={styles.profile}
        sx={{
          p: collapsed ? 1 : 3,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
        }}
      >
        <Avatar
          className={styles.avatar}
          sx={{
            width: collapsed ? 48 : 80,
            height: collapsed ? 48 : 80,
            mb: collapsed ? 0 : 2,
            border: `2px solid ${palette.primary}`,
            boxShadow: "0 4px 14px rgba(99, 102, 241, 0.4)",
            fontSize: "1.8rem",
            fontWeight: "bold",
            backgroundColor: palette.background,
            color: palette.primary,
            fontFamily: "Outfit, sans-serif",
          }}
        >
          {initials}
        </Avatar>

        {!collapsed && <Typography
          variant="h6"
          sx={{
            fontWeight: 700,
            fontFamily: "Outfit, sans-serif",
            color: palette.text,
            maxWidth: "100%",
            overflowWrap: "anywhere",
            letterSpacing: "0.5px",
          }}
        >
          {name}
        </Typography>}

        {!collapsed && <Typography
          variant="body2"
          sx={{
            color: palette.textSecondary,
            fontFamily: "Inter, sans-serif",
            fontWeight: 500,
            mt: 0.5,
          }}
        >
          {user ? role : "MT Portfolio"}
        </Typography>}
      </Box>

      <Divider className={styles.divider} sx={{ mx: 2, opacity: 0.5 }} />

      {/* Menu Navigation Section */}
      <Box className={styles.menu} sx={{ flexGrow: 1, py: 3, px: 1, overflowY: "auto" }}>
        <SidebarMenu collapsed={collapsed} />
        {canOpenLog && !collapsed && (
          <Link href="/visit-logs" className="block px-4 py-2 text-sm font-semibold">
            ประวัติการเข้าชม
          </Link>
        )}
      </Box>

      <Divider className={styles.divider} sx={{ mx: 2, opacity: 0.5 }} />

      {/* Footer / Social Links Section */}
      <Box
        className={styles.footer}
        sx={{
          p: collapsed ? 1 : 3,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 1.5,
        }}
      >
        {user && (
          <MuiButton
            aria-label="ออกจากระบบ"
            title="ออกจากระบบ"
            disabled={loggingOut}
            onClick={logout}
            sx={{
              width: collapsed ? 48 : "100%",
              minWidth: 0,
              minHeight: 42,
              gap: 1,
              color: "var(--sidebar-accent)",
              border: "1px solid currentColor",
              borderRadius: 3,
              fontWeight: 600,
              "&:hover": { backgroundColor: "rgba(190, 65, 65, 0.09)" },
            }}
          >
            <LogOut size={18} aria-hidden />
            {!collapsed && (loggingOut ? "กำลังออกจากระบบ…" : "ออกจากระบบ")}
          </MuiButton>
        )}
        <Snackbar
          open={logoutFailed}
          message="ออกจากระบบไม่สำเร็จ กรุณาลองอีกครั้ง"
          autoHideDuration={5000}
          onClose={() => setLogoutFailed(false)}
        />
        <Box sx={{ display: "flex", width: "100%", gap: 1, justifyContent: "center" }}>
          <Button
            type={buttonMode === "dark" ? "default" : "primary"}
            icon={
              buttonMode === "dark" ? (
                <LightModeRoundedIcon />
              ) : (
                <DarkModeRoundedIcon />
              )
            }
            aria-disabled={previousMode !== null}
            onClick={(event) => {
              event.stopPropagation();
              changeTheme(event.currentTarget);
            }}
            style={{
              width: collapsed ? 48 : "100%",
              borderColor: buttonPalette.border,
              color: buttonPalette.text,
              backgroundColor: buttonPalette.background,
              boxShadow: "none",
              transition: "all 0.3s ease",
            }}
          >
            {!collapsed && (buttonMode === "dark" ? "Light" : "Dark")}
          </Button>
        </Box>

        {!collapsed && <Box sx={{ display: "flex", gap: 1 }}>
          <IconButton
            href="https://github.com"
            target="_blank"
            size="small"
            sx={{
              color: palette.textSecondary,
              "&:hover": {
                color: palette.primary,
                backgroundColor: "rgba(99, 102, 241, 0.1)",
              },
            }}
          >
            <GitHubIcon fontSize="small" />
          </IconButton>
          <IconButton
            href="https://linkedin.com"
            target="_blank"
            size="small"
            sx={{
              color: palette.textSecondary,
              "&:hover": {
                color: palette.primary,
                backgroundColor: "rgba(99, 102, 241, 0.1)",
              },
            }}
          >
            <LinkedInIcon fontSize="small" />
          </IconButton>
          <IconButton
            href="mailto:contact@example.com"
            size="small"
            sx={{
              color: palette.textSecondary,
              "&:hover": {
                color: palette.primary,
                backgroundColor: "rgba(99, 102, 241, 0.1)",
              },
            }}
          >
            <EmailIcon fontSize="small" />
          </IconButton>
        </Box>}
        {!collapsed && <Typography
          variant="caption"
          sx={{
            color: palette.textSecondary,
            fontFamily: "Inter, sans-serif",
            fontSize: "0.75rem",
          }}
        >
          © 2026 Monthawat. All rights reserved.
        </Typography>}
      </Box>
    </Box>
  );
}
