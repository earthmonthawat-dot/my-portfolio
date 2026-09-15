'use client';

import SidebarLayout from '@/components/templates/SidebarLayout';
import ProjectsModule from '@/modules/projects';
import { useAppTheme } from '@/theme/ThemeProvider';

export default function ProjectsPage() {
  const { mode, toggleMode } = useAppTheme();

  return (
    <SidebarLayout mode={mode} onToggleMode={toggleMode}>
      <ProjectsModule />
    </SidebarLayout>
  );
}
