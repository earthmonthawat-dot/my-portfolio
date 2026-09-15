'use client';

import SidebarLayout from '@/components/templates/SidebarLayout';
import HomeModule from '@/modules/home';
import { useAppTheme } from '@/theme/ThemeProvider';

export default function Home() {
  const { mode, toggleMode } = useAppTheme();

  return (
    <SidebarLayout mode={mode} onToggleMode={toggleMode}>
      <HomeModule mode={mode} />
    </SidebarLayout>
  );
}
