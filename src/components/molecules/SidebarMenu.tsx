'use client';

import React from 'react';
import { List } from '@mui/material';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import WorkHistoryRoundedIcon from '@mui/icons-material/WorkHistoryRounded';
import CodeRoundedIcon from '@mui/icons-material/CodeRounded';
import EmailRoundedIcon from '@mui/icons-material/EmailRounded';
import LocalBarRoundedIcon from '@mui/icons-material/LocalBarRounded';
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded';
import SportsEsportsRoundedIcon from '@mui/icons-material/SportsEsportsRounded';
import SidebarItem from '../atoms/SidebarItem';

export default function SidebarMenu() {
  const menuItems = [
    { label: 'Home', href: '/', icon: <HomeRoundedIcon /> },
    // { label: 'Projects', href: '/projects', icon: <WorkHistoryRoundedIcon /> },
    { label: 'Drunk Deck 🍻', href: '/drinking-game', icon: <LocalBarRoundedIcon /> },
    { label: 'หารบิล / โอนเงิน', href: '/bill-splitter', icon: <ReceiptLongRoundedIcon /> },
    { label: 'Mini Games', href: '/mini-games', icon: <SportsEsportsRoundedIcon /> },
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
        />
      ))}
    </List>
  );
}
