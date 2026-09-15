'use client';

import SidebarLayout from '@/components/templates/SidebarLayout';
import DrinkingGameModule from '@/modules/drinking-game';
import { useAppTheme } from '@/theme/ThemeProvider';

export default function DrinkingGamePage() {
  const { mode, toggleMode } = useAppTheme();

  return (
    <SidebarLayout mode={mode} onToggleMode={toggleMode}>
      <DrinkingGameModule mode={mode} />
    </SidebarLayout>
  );
}
