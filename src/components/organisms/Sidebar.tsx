"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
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
import {
  clearStoredSession,
  getStoredSession,
  type LoginSession,
} from "@/lib/auth";

interface SidebarProps {
  mode: AppThemeMode;
  onToggleMode: () => void;
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
}

export default function Sidebar({ mode, onToggleMode, collapsed = false, onToggleCollapsed }: SidebarProps) {
  const palette = getThemeColors(mode);
  const [session, setSession] = useState<LoginSession | null>(() =>
    getStoredSession(),
  );
  const router = useRouter();

  const handleLogout = () => {
    clearStoredSession();
    setSession(null);
    router.push("/login");
  };

  return (
    <Box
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
          aria-label={collapsed ? "ขยาย sidebar" : "ย่อ sidebar"}
          onClick={onToggleCollapsed}
          sx={{ alignSelf: collapsed ? "center" : "flex-end", m: 1, color: palette.textSecondary }}
        >
          {collapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
        </IconButton>
      </Tooltip>

      {/* Profile Section */}
      <Box
        sx={{
          p: collapsed ? 1 : 3,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
        }}
      >
        <Avatar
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
          {session?.username
            ? String(session.username).trim().slice(0, 2).toUpperCase()
            : "MT"}
        </Avatar>

        {!collapsed && <Typography
          variant="h6"
          sx={{
            fontWeight: 700,
            fontFamily: "Outfit, sans-serif",
            color: palette.text,
            letterSpacing: "0.5px",
          }}
        >
          {session ? `Welcome, ${session.username}` : "Monthawat B."}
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
          {session ? "Logged in" : "Front end Developer"}
        </Typography>}
      </Box>

      <Divider sx={{ mx: 2, opacity: 0.5 }} />

      {/* Menu Navigation Section */}
      <Box sx={{ flexGrow: 1, py: 3, px: 1, overflowY: "auto" }}>
        <SidebarMenu collapsed={collapsed} />
      </Box>

      <Divider sx={{ mx: 2, opacity: 0.5 }} />

      {/* Footer / Social Links Section */}
      <Box
        sx={{
          p: collapsed ? 1 : 3,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 1.5,
        }}
      >
        <Box sx={{ display: "flex", width: "100%", gap: 1, justifyContent: "center" }}>
          <Button
            type={mode === "dark" ? "default" : "primary"}
            icon={
              mode === "dark" ? (
                <LightModeRoundedIcon />
              ) : (
                <DarkModeRoundedIcon />
              )
            }
            onClick={onToggleMode}
            style={{
              width: collapsed ? 48 : "100%",
              borderColor: palette.border,
              color: palette.text,
              backgroundColor: palette.background,
              boxShadow: "none",
              transition: "all 0.3s ease",
            }}
          >
            {!collapsed && (mode === "dark" ? "Light" : "Dark")}
          </Button>
        </Box>

        {session ? (
          <Button
            danger
            onClick={handleLogout}
            style={{
              width: collapsed ? 48 : "100%",
            }}
          >
            {collapsed ? "↪" : "Logout"}
          </Button>
        ) : (
          <Button
            type="primary"
            onClick={() => router.push("/login")}
            style={{
              width: collapsed ? 48 : "100%",
            }}
          >
            {collapsed ? "↪" : "Login"}
          </Button>
        )}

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
