'use client';

import React from 'react';
import { Box, Typography } from '@mui/material';
import { colors } from '@/theme/theme';

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: 'left' | 'center';
}

export default function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
}: SectionHeadingProps) {
  return (
    <Box sx={{ mb: 6, textAlign: align }}>
      {eyebrow && (
        <Typography
          variant="overline"
          sx={{
            display: 'block',
            color: colors.primary,
            fontWeight: 700,
            letterSpacing: '0.24em',
            mb: 1.25,
          }}
        >
          {eyebrow}
        </Typography>
      )}

      <Typography
        variant="h3"
        sx={{
          fontSize: { xs: '2.2rem', md: '2.8rem' },
          fontWeight: 800,
          fontFamily: 'Outfit, sans-serif',
          color: colors.text,
          mb: description ? 2 : 0,
        }}
      >
        {title}
      </Typography>

      {description && (
        <Typography
          variant="body1"
          sx={{
            color: colors.textSecondary,
            fontFamily: 'Inter, sans-serif',
            maxWidth: 640,
            mx: align === 'center' ? 'auto' : 0,
          }}
        >
          {description}
        </Typography>
      )}
    </Box>
  );
}
