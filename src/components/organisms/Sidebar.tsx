"use client";

import React from "react";
import Link from "next/link";
import { useVisitorName } from "@/components/atoms/VisitorGate";
import { VISIT_ADMIN_NAME } from "@/lib/visitor-profile";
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
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
}

export default function Sidebar({ mode, onToggleMode, collapsed = false, onToggleCollapsed }: SidebarProps) {
  const palette = getThemeColors(mode);
  const canOpenLog = useVisitorName() === VISIT_ADMIN_NAME;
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
          MT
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
          Monthawat B.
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
          Front end Developer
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
