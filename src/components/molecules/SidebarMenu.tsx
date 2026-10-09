'use client';

import React from 'react';
import { List } from '@mui/material';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import EmailRoundedIcon from '@mui/icons-material/EmailRounded';
import LocalBarRoundedIcon from '@mui/icons-material/LocalBarRounded';
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded';
import SummarizeRoundedIcon from '@mui/icons-material/SummarizeRounded';
import SidebarItem from '../atoms/SidebarItem';

export default function SidebarMenu({ collapsed = false }: { collapsed?: boolean }) {
  const menuItems = [
    { label: 'Home', href: '/', icon: <HomeRoundedIcon /> },
    { label: 'สรุปลิงก์', href: '/link-summary', icon: <SummarizeRoundedIcon /> },
    // { label: 'Projects', href: '/projects', icon: <WorkHistoryRoundedIcon /> },
    { label: 'Drunk Deck 🍻', href: '/drinking-game', icon: <LocalBarRoundedIcon /> },
    { label: 'หารบิล / โอนเงิน', href: '/bill-splitter', icon: <ReceiptLongRoundedIcon /> },
    // { label: 'Skills', href: '/skills', icon: <CodeRoundedIcon /> },
    { label: 'Contact', href: '/contact', icon: <EmailRoundedIcon /> },
  ];

  return (
    <List sx={{ width: '100%', px: 1, py: 0 }}>
      {menuItems.map((item) => (
        <SidebarItem
          key={item.href}
          label={item.label}
          icon={item.icon}
          href={item.href}
          collapsed={collapsed}
        />
      ))}
    </List>
  );
}
