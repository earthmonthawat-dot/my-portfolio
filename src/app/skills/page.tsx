'use client';

import SidebarLayout from '@/components/templates/SidebarLayout';
import SkillsModule from '@/modules/skills';
import { useAppTheme } from '@/theme/ThemeProvider';

export default function SkillsPage() {
  const { mode, toggleMode } = useAppTheme();

  return (
    <SidebarLayout mode={mode} onToggleMode={toggleMode}>
      <SkillsModule />
    </SidebarLayout>
  );
}
