'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Box, Drawer, IconButton, useTheme, useMediaQuery } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import Sidebar from '../organisms/Sidebar';
import { getThemeColors, type AppThemeMode } from '@/theme/theme';
import { getStoredSession } from '@/lib/auth';

interface SidebarLayoutProps {
  children: React.ReactNode;
  mode: AppThemeMode;
  onToggleMode: () => void;
}

export default function SidebarLayout({ children, mode, onToggleMode }: SidebarLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const palette = getThemeColors(mode);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (pathname === '/login') {
      return;
    }

    const session = getStoredSession();
    if (!session) {
      router.replace('/login');
    }
  }, [pathname, router]);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', backgroundColor: palette.background }}>
      {/* Mobile Top Navigation Header */}
      {isMobile && (
        <Box
          sx={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            height: 64,
            backgroundColor: palette.paper,
            borderBottom: `1px solid ${palette.border}`,
            display: 'flex',
            alignItems: 'center',
            px: 2,
            zIndex: 1100,
          }}
        >
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, color: palette.text }}
          >
            <MenuIcon />
          </IconButton>
          <Box sx={{ fontFamily: 'Outfit, sans-serif', fontWeight: 700, fontSize: '1.2rem', color: palette.primary }}>
            MT Portfolio
          </Box>
        </Box>
      )}

      {/* Navigation Sidebar */}
      <Box
        component="nav"
        sx={{ width: { md: sidebarCollapsed ? 80 : 280 }, flexShrink: { md: 0 }, transition: 'width 0.25s ease' }}
      >
        {isMobile ? (
          /* Mobile Drawer Sidebar */
          <Drawer
            variant="temporary"
            open={mobileOpen}
            onClose={handleDrawerToggle}
            ModalProps={{
              keepMounted: true, // Better open performance on mobile.
            }}
            sx={{
              display: { xs: 'block', md: 'none' },
              '& .MuiDrawer-paper': {
                boxSizing: 'border-box',
                width: 280,
                backgroundColor: palette.paper,
                borderRight: `1px solid ${palette.border}`,
              },
            }}
          >
            {/* Click item to close drawer in mobile */}
            <Box onClick={handleDrawerToggle}>
              <Sidebar mode={mode} onToggleMode={onToggleMode} />
            </Box>
          </Drawer>
        ) : (
          /* Desktop Fixed Sidebar */
          <Sidebar mode={mode} onToggleMode={onToggleMode} collapsed={sidebarCollapsed} onToggleCollapsed={() => setSidebarCollapsed((value) => !value)} />
        )}
      </Box>

      {/* Main Content Area */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minWidth: 0,
          width: { md: `calc(100% - ${sidebarCollapsed ? 80 : 280}px)` },
          minHeight: '100vh',
          pt: { xs: '84px', md: 4 }, // Add top padding on mobile to avoid overlapping with top bar
          pb: 4,
          px: { xs: 2, sm: 4, md: 6 },
          transition: 'all 0.3s ease',
        }}
      >
        {children}
      </Box>
    </Box>
  );
}
