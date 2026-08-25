'use client';

import React, { useState } from 'react';
import { Box, Typography, Grid } from '@mui/material';
import { Card, Tag, Tabs, Button } from 'antd';
import LinkOutlined from '@ant-design/icons/LinkOutlined';
import GithubOutlined from '@ant-design/icons/GithubOutlined';
import { colors } from '@/theme/theme';

interface Project {
  title: string;
  description: string;
  category: string;
  tags: string[];
  gradient: string;
  githubUrl: string;
  liveUrl: string;
}

export default function ProjectsModule() {
  const [activeTab, setActiveTab] = useState('all');

  const projects: Project[] = [
    {
      title: 'Drunk Deck (Drinking Card Game) 🍻',
      description: 'A premium, interactive, and mobile-responsive drinking card game based on the classic "King\'s Cup" rules, customized for fun social gatherings with beautiful neon-party design and 3D card flipping animations.',
      category: 'frontend',
      tags: ['Next.js', 'TypeScript', 'CSS 3D', 'MUI', 'Ant Design'],
      gradient: 'linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)',
      githubUrl: 'https://github.com',
      liveUrl: '/drinking-game',
    },
    {
      title: 'E-Commerce Platform',
      description: 'A full-featured e-commerce site with product search, cart operations, checkout processing, and admin analytics dashboard.',
      category: 'fullstack',
      tags: ['Next.js', 'TypeScript', 'Node.js', 'MongoDB', 'MUI'],
      gradient: 'linear-gradient(135deg, #6366f1 0%, #4338ca 100%)',
      githubUrl: 'https://github.com',
      liveUrl: 'https://example.com',
    },
    {
      title: 'Task Management System',
      description: 'Collaborative task planner dashboard with real-time updates, kanban board workspace, and task assignments.',
      category: 'fullstack',
      tags: ['React', 'NestJS', 'PostgreSQL', 'Socket.io', 'Ant Design'],
      gradient: 'linear-gradient(135deg, #14b8a6 0%, #0f766e 100%)',
      githubUrl: 'https://github.com',
      liveUrl: 'https://example.com',
    },
    {
      title: 'Crypto Analytics Portfolio',
      description: 'Web app tracking real-time crypto currencies, calculating gains/losses, and presenting responsive interactive price charts.',
      category: 'frontend',
      tags: ['Next.js', 'TypeScript', 'Recharts', 'CoinGecko API', 'MUI'],
      gradient: 'linear-gradient(135deg, #f59e0b 0%, #b45309 100%)',
      githubUrl: 'https://github.com',
      liveUrl: 'https://example.com',
    },
    {
      title: 'AI Image Generator Web App',
      description: 'Web dashboard integration with OpenAI API to generate images based on prompts with save, search, and sharing features.',
      category: 'frontend',
      tags: ['React', 'Tailwind', 'OpenAI SDK', 'Framer Motion'],
      gradient: 'linear-gradient(135deg, #ec4899 0%, #be185d 100%)',
      githubUrl: 'https://github.com',
      liveUrl: 'https://example.com',
    },
    {
      title: 'Developer Networking App',
      description: 'A social application for developers to build profiles, post tutorials, join discussion threads, and network.',
      category: 'fullstack',
      tags: ['Next.js', 'GraphQL', 'Apollo', 'Prisma', 'PostgreSQL'],
      gradient: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)',
      githubUrl: 'https://github.com',
      liveUrl: 'https://example.com',
    },
  ];

  const filteredProjects = activeTab === 'all' 
    ? projects 
    : projects.filter(p => p.category === activeTab);

  const tabItems = [
    { key: 'all', label: 'All Projects' },
    { key: 'frontend', label: 'Frontend' },
    { key: 'fullstack', label: 'Full Stack' },
  ];

  return (
    <Box sx={{ py: 2 }}>
      {/* Header */}
      <Box sx={{ mb: 6 }}>
        <Typography
          variant="h3"
          sx={{
            fontSize: { xs: '2.2rem', md: '2.8rem' },
            fontWeight: 800,
            fontFamily: 'Outfit, sans-serif',
            color: colors.text,
            mb: 2,
          }}
        >
          Front-end Projects
        </Typography>
        <Typography
          variant="body1"
          sx={{
            color: colors.textSecondary,
            fontFamily: 'Inter, sans-serif',
            maxWidth: 600,
          }}
        >
          A curated selection of front-end projects that highlights my UI engineering, interaction design, and product-focused development approach.
        </Typography>
      </Box>

      {/* Tabs Filter (Ant Design) */}
      <Box sx={{ mb: 4 }}>
        <Tabs
          defaultActiveKey="all"
          onChange={setActiveTab}
          items={tabItems}
          size="large"
          style={{ marginBottom: 24 }}
        />
      </Box>

      {/* Projects Grid */}
      <Grid container spacing={4}>
        {filteredProjects.map((project, index) => (
          <Grid size={{ xs: 12, sm: 6 }} key={index}>
            {/* Project Card (Ant Design) */}
            <Card
              hoverable
              styles={{
                body: {
                  padding: 24,
                  backgroundColor: colors.paper,
                  borderTop: 'none',
                }
              }}
              style={{
                borderRadius: 12,
                overflow: 'hidden',
                borderColor: colors.border,
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
              }}
              cover={
                <div
                  style={{
                    height: 180,
                    background: project.gradient,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                  }}
                >
                  <Typography
                    variant="h4"
                    sx={{
                      color: '#ffffff',
                      fontWeight: 800,
                      opacity: 0.25,
                      textTransform: 'uppercase',
                      letterSpacing: '3px',
                      fontFamily: 'Outfit, sans-serif',
                      userSelect: 'none',
                    }}
                  >
                    Showcase
                  </Typography>
                </div>
              }
            >
              <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', flexGrow: 1 }}>
                <Typography
                  variant="h5"
                  sx={{
                    fontFamily: 'Outfit, sans-serif',
                    fontWeight: 700,
                    color: colors.text,
                    mb: 1,
                  }}
                >
                  {project.title}
                </Typography>
                
                <Typography
                  variant="body2"
                  sx={{
                    fontFamily: 'Inter, sans-serif',
                    color: colors.textSecondary,
                    mb: 3,
                    lineHeight: 1.6,
                    flexGrow: 1,
                  }}
                >
                  {project.description}
                </Typography>

                {/* Tech Tags */}
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mb: 3 }}>
                  {project.tags.map((tag) => (
                    <Tag
                      key={tag}
                      color="blue"
                      style={{
                        margin: 0,
                        backgroundColor: 'rgba(99, 102, 241, 0.08)',
                        borderColor: 'rgba(99, 102, 241, 0.2)',
                        color: colors.primary,
                        borderRadius: 4,
                        fontWeight: 500,
                        fontFamily: 'Inter, sans-serif',
                      }}
                    >
                      {tag}
                    </Tag>
                  ))}
                </Box>

                {/* Action buttons (Ant Design) */}
                <Box sx={{ display: 'flex', gap: 2, mt: 'auto' }}>
                  <Button
                    type="link"
                    icon={<GithubOutlined />}
                    href={project.githubUrl}
                    target="_blank"
                    style={{
                      padding: 0,
                      color: colors.text,
                      display: 'flex',
                      alignItems: 'center',
                      fontWeight: 600,
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = colors.primary)}
                    onMouseLeave={(e) => (e.currentTarget.style.color = colors.text)}
                  >
                    Code
                  </Button>
                  <Button
                    type="link"
                    icon={<LinkOutlined />}
                    href={project.liveUrl}
                    target="_blank"
                    style={{
                      padding: 0,
                      color: colors.primary,
                      display: 'flex',
                      alignItems: 'center',
                      fontWeight: 600,
                    }}
                  >
                    Demo
                  </Button>
                </Box>
              </Box>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}
