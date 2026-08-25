'use client';

import React from 'react';
import { Paper, PaperProps } from '@mui/material';
import { colors } from '@/theme/theme';

interface GlassPanelProps extends PaperProps {
  children: React.ReactNode;
}

export default function GlassPanel({ children, sx, ...props }: GlassPanelProps) {
  return (
    <Paper
      {...props}
      sx={{
        backgroundColor: colors.paper,
        borderColor: colors.border,
        borderWidth: 1,
        borderStyle: 'solid',
        borderRadius: 3,
        ...sx,
      }}
    >
      {children}
    </Paper>
  );
}
