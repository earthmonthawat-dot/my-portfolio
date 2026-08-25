'use client';

import React from 'react';
import { Box, Typography, Avatar, Divider, IconButton } from '@mui/material';
import GitHubIcon from '@mui/icons-material/GitHub';
import LinkedInIcon from '@mui/icons-material/LinkedIn';
import EmailIcon from '@mui/icons-material/Email';
import SidebarMenu from '../molecules/SidebarMenu';
import { colors } from '@/theme/theme';

export default function Sidebar() {
  return (
    <Box
      sx={{
        width: 280,
        height: '100vh',
        backgroundColor: colors.paper,
        borderRight: `1px solid ${colors.border}`,
        display: 'flex',
        flexDirection: 'column',
        position: 'fixed',
        left: 0,
        top: 0,
        zIndex: 1200,
      }}
    >
      {/* Profile Section */}
      <Box
        sx={{
          p: 3,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
        }}
      >
        <Avatar
          sx={{
            width: 80,
            height: 80,
            mb: 2,
            border: `2px solid ${colors.primary}`,
            boxShadow: '0 4px 14px rgba(99, 102, 241, 0.4)',
            fontSize: '1.8rem',
            fontWeight: 'bold',
            backgroundColor: colors.background,
            color: colors.primary,
            fontFamily: 'Outfit, sans-serif',
          }}
        >
          MT
        </Avatar>
        
        <Typography
          variant="h6"
          sx={{
            fontWeight: 700,
            fontFamily: 'Outfit, sans-serif',
            color: colors.text,
            letterSpacing: '0.5px',
          }}
        >
          Monthawat B.
        </Typography>
        
        <Typography
          variant="body2"
          sx={{
            color: colors.textSecondary,
            fontFamily: 'Inter, sans-serif',
            fontWeight: 500,
            mt: 0.5,
          }}
        >
          Front end Developer
        </Typography>
      </Box>

      <Divider sx={{ mx: 2, opacity: 0.5 }} />

      {/* Menu Navigation Section */}
      <Box sx={{ flexGrow: 1, py: 3, px: 1, overflowY: 'auto' }}>
        <SidebarMenu />
      </Box>

      <Divider sx={{ mx: 2, opacity: 0.5 }} />

      {/* Footer / Social Links Section */}
      <Box
        sx={{
          p: 3,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 1.5,
        }}
      >
        <Box sx={{ display: 'flex', gap: 1 }}>
          <IconButton
            href="https://github.com"
            target="_blank"
            size="small"
            sx={{
              color: colors.textSecondary,
              '&:hover': { color: colors.primary, backgroundColor: 'rgba(99, 102, 241, 0.1)' },
            }}
          >
            <GitHubIcon fontSize="small" />
          </IconButton>
          <IconButton
            href="https://linkedin.com"
            target="_blank"
            size="small"
            sx={{
              color: colors.textSecondary,
              '&:hover': { color: colors.primary, backgroundColor: 'rgba(99, 102, 241, 0.1)' },
            }}
          >
            <LinkedInIcon fontSize="small" />
          </IconButton>
          <IconButton
            href="mailto:contact@example.com"
            size="small"
            sx={{
              color: colors.textSecondary,
              '&:hover': { color: colors.primary, backgroundColor: 'rgba(99, 102, 241, 0.1)' },
            }}
          >
            <EmailIcon fontSize="small" />
          </IconButton>
        </Box>
        <Typography
          variant="caption"
          sx={{
            color: colors.textSecondary,
            fontFamily: 'Inter, sans-serif',
            fontSize: '0.75rem',
          }}
        >
          © 2026 Monthawat. All rights reserved.
        </Typography>
      </Box>
    </Box>
  );
}
