'use client';

import React from 'react';
import { Box, Typography, Grid } from '@mui/material';
import { Button, Space } from 'antd';
import Link from 'next/link';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CodeIcon from '@mui/icons-material/Code';
import StorageIcon from '@mui/icons-material/Storage';
import PaletteIcon from '@mui/icons-material/Palette';
import { getThemeColors, type AppThemeMode } from '@/theme/theme';
import SectionHeading from '@/components/atoms/SectionHeading';
import GlassPanel from '@/components/atoms/GlassPanel';
import AgenticFactory3D from '@/components/ui/agentic-factory-3d';
import styles from './home.module.css';

interface HomeModuleProps {
  mode: AppThemeMode;
}

export default function HomeModule({ mode }: HomeModuleProps) {
  const palette = getThemeColors(mode);
  const isDark = mode === 'dark';
  const services = [
    {
      title: 'Frontend Development',
      description: 'Responsive interfaces built with React, Next.js, and CSS.',
      icon: <CodeIcon sx={{ fontSize: 40, color: palette.primary }} />,
    },
    {
      title: 'Performance & UX Engineering',
      description: 'I work on page speed and accessibility across devices and browsers.',
      icon: <StorageIcon sx={{ fontSize: 40, color: palette.secondary }} />,
    },
    {
      title: 'Design Systems & UI Craft',
      description: 'I build reusable components and interface patterns with Ant Design and MUI.',
      icon: <PaletteIcon sx={{ fontSize: 40, color: palette.success }} />,
    },
  ];

  return (
    <Box className={styles.root} data-mode={mode} sx={{ py: 2 }}>
      {/* Hero Section */}
      <Box
        className={styles.hero}
        sx={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          minHeight: '60vh',
          mb: 8,
          position: 'relative',
        }}
      >
        <Typography
          variant="h6"
          className={styles.eyebrow}
          sx={{
            color: palette.primary,
            fontWeight: 600,
            letterSpacing: '2px',
            textTransform: 'uppercase',
            mb: 2,
            fontFamily: 'Outfit, sans-serif',
          }}
        >
          Front-end developer portfolio
        </Typography>
        
        <Typography
          variant="h1"
          className={styles.headline}
          sx={{
            fontSize: { xs: '2.5rem', sm: '3.5rem', md: '4.5rem' },
            fontWeight: 800,
            fontFamily: 'Outfit, sans-serif',
            color: palette.text,
            lineHeight: 1.1,
            mb: 3,
            maxWidth: 800,
          }}
        >
          I build <span className={styles.accent}>front-end interfaces.</span>
        </Typography>

        <Typography
          variant="body1"
          sx={{
            fontSize: { xs: '1rem', sm: '1.2rem' },
            color: palette.textSecondary,
            fontFamily: 'Inter, sans-serif',
            maxWidth: 600,
            mb: 5,
            lineHeight: 1.6,
          }}
        >
          I build responsive web interfaces with React and Next.js. I focus on page speed and accessible interaction.
        </Typography>

        <Space size="middle" wrap>
          {/* ป้องกันปัญหา HTML nesting error ด้วยการครอบสไตล์ไว้ที่ Link หรือใช้ href ในปุ่ม */}
          <Link href="/projects" style={{ textDecoration: 'none' }}>
            <Button
              type="primary"
              size="large"
              style={{
                height: 52,
                padding: '0 32px',
                fontSize: 16,
                fontWeight: 600,
                borderRadius: 8,
                backgroundColor: palette.primary,
                borderColor: palette.primary,
                boxShadow: isDark ? '0 4px 14px rgba(99, 102, 241, 0.4)' : '0 4px 14px rgba(79, 70, 229, 0.2)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              View My Work <ArrowForwardIcon style={{ fontSize: 18 }} />
            </Button>
          </Link>

          <Link href="/contact" style={{ textDecoration: 'none' }}>
            <Button
              size="large"
              style={{
                height: 52,
                padding: '0 32px',
                fontSize: 16,
                fontWeight: 600,
                borderRadius: 8,
                color: palette.text,
                backgroundColor: isDark ? 'transparent' : 'rgba(255,255,255,0.7)',
                borderColor: palette.border,
              }}
            >
              Contact Me
            </Button>
          </Link>
        </Space>
      </Box>

      {/* Services Section */}
      <Box sx={{ mb: 8 }}>
        <SectionHeading eyebrow="Core strengths" title="What I Do" />

        <Grid container spacing={3}>
          {services.map((service, index) => (
            <Grid size={{ xs: 12, md: 4 }} key={index}>
              <GlassPanel
                className={styles.panel}
                sx={{
                  p: 4,
                  height: '100%',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  '&:hover': {
                    transform: 'translateY(-6px)',
                    borderColor: palette.primary,
                    boxShadow: isDark ? '0 10px 30px rgba(99, 102, 241, 0.1)' : '0 10px 30px rgba(79, 70, 229, 0.12)',
                  },
                }}
              >
                <Box sx={{ mb: 3 }}>{service.icon}</Box>
                <Typography
                  variant="h5"
                  sx={{
                    fontWeight: 700,
                    fontFamily: 'Outfit, sans-serif',
                    color: palette.text,
                    mb: 1.5,
                  }}
                >
                  {service.title}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    color: palette.textSecondary,
                    fontFamily: 'Inter, sans-serif',
                    lineHeight: 1.6,
                    fontSize: '0.95rem',
                  }}
                >
                  {service.description}
                </Typography>
              </GlassPanel>
            </Grid>
          ))}
        </Grid>
      </Box>

      <Box component="section" sx={{ mb: 8 }}>
        <SectionHeading eyebrow="Interactive 3D" title="From Code to Production" />
        <AgenticFactory3D height="clamp(560px, 78vh, 760px)" />
      </Box>
    </Box>
  );
}