'use client';

import React, { useState } from 'react';
import { Box, Drawer, IconButton, useTheme, useMediaQuery } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import Sidebar from '../organisms/Sidebar';
import { colors } from '@/theme/theme';

interface SidebarLayoutProps {
  children: React.ReactNode;
}

export default function SidebarLayout({ children }: SidebarLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', backgroundColor: colors.background }}>
      {/* Mobile Top Navigation Header */}
      {isMobile && (
        <Box
          sx={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            height: 64,
            backgroundColor: colors.paper,
            borderBottom: `1px solid ${colors.border}`,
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
            sx={{ mr: 2, color: colors.text }}
          >
            <MenuIcon />
          </IconButton>
          <Box sx={{ fontFamily: 'Outfit, sans-serif', fontWeight: 700, fontSize: '1.2rem', color: colors.primary }}>
            MT Portfolio
          </Box>
        </Box>
      )}

      {/* Navigation Sidebar */}
      <Box
        component="nav"
        sx={{ width: { md: 280 }, flexShrink: { md: 0 } }}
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
                backgroundColor: colors.paper,
                borderRight: `1px solid ${colors.border}`,
              },
            }}
          >
            {/* Click item to close drawer in mobile */}
            <Box onClick={handleDrawerToggle}>
              <Sidebar />
            </Box>
          </Drawer>
        ) : (
          /* Desktop Fixed Sidebar */
          <Sidebar />
        )}
      </Box>

      {/* Main Content Area */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: { md: `calc(100% - 280px)` },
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
