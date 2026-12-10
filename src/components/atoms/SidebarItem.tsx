'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ListItemButton, ListItemIcon, ListItemText, Typography } from '@mui/material';
import { colors } from '@/theme/theme';
import styles from './sidebar-item.module.css';

interface SidebarItemProps {
  label: string;
  icon: React.ReactNode;
  href: string;
  collapsed?: boolean;
}

export default function SidebarItem({ label, icon, href, collapsed = false }: SidebarItemProps) {
  const pathname = usePathname();
  const isActive = pathname === href || (href !== '/' && pathname.startsWith(href));

  return (
    <Link href={href} style={{ textDecoration: 'none', color: 'inherit', width: '100%' }}>
      <ListItemButton
        className={styles.item}
        data-active={isActive}
        data-collapsed={collapsed}
        sx={{
          py: 1.5,
          px: collapsed ? 1.5 : 3,
          justifyContent: collapsed ? 'center' : 'flex-start',
          my: 0.5,
          borderRadius: 2,
          position: 'relative',
          transition: 'all 0.2s ease-in-out',
          backgroundColor: isActive ? 'rgba(99, 102, 241, 0.12)' : 'transparent',
          color: isActive ? colors.primary : colors.textSecondary,
          '&:hover': {
            backgroundColor: isActive ? 'rgba(99, 102, 241, 0.18)' : 'rgba(255, 255, 255, 0.05)',
            color: colors.text,
            transform: 'translateX(4px)',
            '& .mui-icon': {
              color: colors.primary,
            },
          },
        }}
      >
        <ListItemIcon
          className="mui-icon"
          sx={{
            minWidth: collapsed ? 0 : 40,
            color: isActive ? colors.primary : colors.textSecondary,
            transition: 'color 0.2s ease-in-out',
          }}
        >
          {icon}
        </ListItemIcon>
        
        {!collapsed && (
          <ListItemText
            primary={
              <Typography
                sx={{
                  fontSize: '0.95rem',
                  fontWeight: isActive ? 600 : 500,
                  fontFamily: 'Outfit, sans-serif',
                }}
              >
                {label}
              </Typography>
            }
          />
        )}
      </ListItemButton>
    </Link>
  );
}
