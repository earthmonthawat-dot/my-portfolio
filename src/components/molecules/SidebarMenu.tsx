'use client';

import React from 'react';
import { List } from '@mui/material';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import EmailRoundedIcon from '@mui/icons-material/EmailRounded';
import LocalBarRoundedIcon from '@mui/icons-material/LocalBarRounded';
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded';
import CasinoRoundedIcon from '@mui/icons-material/CasinoRounded';
import SportsEsportsRoundedIcon from '@mui/icons-material/SportsEsportsRounded';
import SidebarItem from '../atoms/SidebarItem';

export default function SidebarMenu({ collapsed = false }: { collapsed?: boolean }) {
  const menuItems = [
    { label: 'Home', href: '/', icon: <HomeRoundedIcon /> },
    // { label: 'Projects', href: '/projects', icon: <WorkHistoryRoundedIcon /> },
    { label: 'Drunk Deck 🍻', href: '/drinking-game', icon: <LocalBarRoundedIcon /> },
    { label: 'ทายเลขพร้อมกัน', href: '/mini-games/number-guess/modes', icon: <CasinoRoundedIcon /> },
    { label: 'จระเข้งับนิ้ว', href: '/mini-games/crocodile', icon: <SportsEsportsRoundedIcon /> },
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
