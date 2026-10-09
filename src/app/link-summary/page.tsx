'use client';

import SidebarLayout from '@/components/templates/SidebarLayout';
import LinkSummaryModule from '@/modules/link-summary';
import { useAppTheme } from '@/theme/ThemeProvider';

export default function LinkSummaryPage() {
  const { mode, toggleMode } = useAppTheme();

  return (
    <SidebarLayout mode={mode} onToggleMode={toggleMode}>
      <LinkSummaryModule />
    </SidebarLayout>
  );
}