'use client';

import React from 'react';
import { Box, Typography, Grid } from '@mui/material';
import { Progress, Tag } from 'antd';
import { colors } from '@/theme/theme';
import SectionHeading from '@/components/atoms/SectionHeading';
import GlassPanel from '@/components/atoms/GlassPanel';

interface Skill {
  name: string;
  level: number;
}

interface SkillCategory {
  title: string;
  skills: Skill[];
}

export default function SkillsModule() {
  const categories: SkillCategory[] = [
    {
      title: 'Frontend Development',
      skills: [
        { name: 'React / Next.js', level: 92 },
        { name: 'TypeScript', level: 88 },
        { name: 'HTML5 & Modern CSS', level: 90 },
        { name: 'Ant Design & MUI', level: 95 },
        { name: 'State Management (Redux, Zustand)', level: 80 },
      ],
    },
    {
      title: 'Backend & APIs',
      skills: [
        { name: 'Node.js (Express / NestJS)', level: 85 },
        { name: 'GraphQL / Apollo', level: 75 },
        { name: 'RESTful API Architecture', level: 90 },
        { name: 'Python / Django', level: 70 },
        { name: 'Microservices', level: 65 },
      ],
    },
    {
      title: 'Database & Infrastructure',
      skills: [
        { name: 'PostgreSQL / MySQL', level: 82 },
        { name: 'MongoDB / Redis', level: 80 },
        { name: 'Prisma / Sequelize ORM', level: 85 },
        { name: 'Docker Containers', level: 75 },
        { name: 'Git & CI/CD Pipelines', level: 88 },
      ],
    },
  ];

  const tools = [
    'Webpack', 'Vite', 'ESLint', 'Prettier', 'Figma', 'Postman', 'Sentry', 'GitHub Actions',
    'Vercel', 'AWS EC2 / S3', 'Render', 'Jest', 'React Testing Library', 'Cypress'
  ];

  return (
    <Box sx={{ py: 2 }}>
      {/* Header */}
      <SectionHeading
        eyebrow="Technical stack"
        title="Front-end Skills & Tools"
        description="A focused view of the technologies and practices I use to build modern, responsive, and maintainable user interfaces."
      />

      {/* Skills Grid */}
      <Grid container spacing={4} sx={{ mb: 6 }}>
        {categories.map((cat, idx) => (
          <Grid size={{ xs: 12, md: 4 }} key={idx}>
            <GlassPanel sx={{ p: 3, height: '100%' }}>
              <Typography
                variant="h5"
                sx={{
                  fontFamily: 'Outfit, sans-serif',
                  fontWeight: 700,
                  color: colors.primary,
                  mb: 3,
                }}
              >
                {cat.title}
              </Typography>

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                {cat.skills.map((skill) => (
                  <Box key={skill.name}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.75 }}>
                      <Typography
                        variant="body2"
                        sx={{
                          fontFamily: 'Inter, sans-serif',
                          fontWeight: 600,
                          color: colors.text,
                        }}
                      >
                        {skill.name}
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{
                          fontFamily: 'Inter, sans-serif',
                          color: colors.textSecondary,
                          fontWeight: 500,
                        }}
                      >
                        {skill.level}%
                      </Typography>
                    </Box>
                    
                    {/* Ant Design Progress Bar integrated inside MUI card */}
                    <Progress
                      percent={skill.level}
                      showInfo={false}
                      strokeColor={colors.primary}
                      railColor="rgba(255, 255, 255, 0.05)"
                    />
                  </Box>
                ))}
              </Box>
            </GlassPanel>
          </Grid>
        ))}
      </Grid>

      {/* Other Tools & Libraries */}
      <GlassPanel sx={{ p: 4 }}>
        <Typography
          variant="h5"
          sx={{
            fontFamily: 'Outfit, sans-serif',
            fontWeight: 700,
            color: colors.text,
            mb: 2.5,
          }}
        >
          UI Tools & Workflow
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {tools.map((tool) => (
            <Tag
              key={tool}
              style={{
                margin: 0,
                padding: '6px 14px',
                fontSize: '0.875rem',
                backgroundColor: 'rgba(20, 184, 166, 0.08)',
                borderColor: 'rgba(20, 184, 166, 0.2)',
                color: colors.secondary,
                borderRadius: 20,
                fontWeight: 500,
                fontFamily: 'Inter, sans-serif',
              }}
            >
              {tool}
            </Tag>
          ))}
        </Box>
      </GlassPanel>
    </Box>
  );
}
