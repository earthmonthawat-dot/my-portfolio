'use client';

import SidebarLayout from '@/components/templates/SidebarLayout';
import MiniGamesModule from '@/modules/mini-games';
import { useAppTheme } from '@/theme/ThemeProvider';

export default function MiniGamesPage() {
  const { mode, toggleMode } = useAppTheme();

  return (
    <SidebarLayout mode={mode} onToggleMode={toggleMode}>
      <MiniGamesModule mode={mode} />
    </SidebarLayout>
  );
}
