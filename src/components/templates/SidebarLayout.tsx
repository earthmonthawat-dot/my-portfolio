'use client';

import React, { useState } from 'react';
import { Box, Drawer, IconButton, useTheme, useMediaQuery } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import { usePathname } from 'next/navigation';
import Image from 'next/image';
import logo from '@/app/icon.png';
import { useAppTheme } from '@/theme/ThemeProvider';
import Sidebar from '../organisms/Sidebar';
import { getThemeColors, type AppThemeMode } from '@/theme/theme';

interface SidebarLayoutProps {
  children: React.ReactNode;
  mode: AppThemeMode;
  onToggleMode: () => void;
}

// Pages that still request a layout reuse the one mounted at the root.
const NavigationContext = React.createContext(false);

export default function SidebarLayout(props: React.PropsWithChildren<Partial<SidebarLayoutProps>>) {
  const nested = React.useContext(NavigationContext);
  const { mode, toggleMode } = useAppTheme();
  if (nested) return props.children;
  return (
    <NavigationContext.Provider value={true}>
      <NavigationShell mode={props.mode ?? mode} onToggleMode={props.onToggleMode ?? toggleMode}>
        {props.children}
      </NavigationShell>
    </NavigationContext.Provider>
  );
}

function NavigationShell({ children, mode, onToggleMode }: SidebarLayoutProps) {
  const path = usePathname();
  const game = path.startsWith('/mini-games/') || path.startsWith('/drinking-game');
  const standalone = game || path === '/visit-logs';
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const palette = getThemeColors(mode);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const handleDrawerToggle = () => {
    setMobileOpen(open => !open);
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
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, fontFamily: 'Outfit, sans-serif', fontWeight: 700, fontSize: '1.2rem', color: palette.primary }}>
            <Image src={logo} width={32} height={32} alt="" unoptimized />
            Monthawat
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
            onClose={() => setMobileOpen(false)}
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
            <Box onClick={() => setMobileOpen(false)}>
              <Sidebar mode={mode} onToggleMode={onToggleMode} onThemeComplete={() => setMobileOpen(false)} />
            </Box>
          </Drawer>
        ) : (
          /* Desktop Fixed Sidebar */
          <Sidebar mode={mode} onToggleMode={onToggleMode} collapsed={sidebarCollapsed} onToggleCollapsed={() => setSidebarCollapsed((value) => !value)} />
        )}
      </Box>

      {/* Main Content Area */}
      <Box
        component={standalone ? 'div' : 'main'}
        data-route={path}
        sx={{
          flexGrow: 1,
          minWidth: 0,
          width: { md: `calc(100% - ${sidebarCollapsed ? 80 : 280}px)` },
          minHeight: '100vh',
          pt: game ? { xs: '64px', md: 0 } : { xs: '84px', md: 4 }, // Add top padding on mobile to avoid overlapping with top bar
          pb: game ? 0 : 4,
          px: game ? 0 : { xs: 2, sm: 4, md: 6 },
          transition: 'all 0.3s ease',
        }}
      >
        {children}
      </Box>
    </Box>
  );
}
