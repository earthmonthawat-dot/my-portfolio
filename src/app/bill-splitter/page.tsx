'use client';

import SidebarLayout from "@/components/templates/SidebarLayout";
import BillSplitterModule from "@/modules/bill-splitter";
import { useAppTheme } from '@/theme/ThemeProvider';

export default function BillSplitterPage() {
  const { mode, toggleMode } = useAppTheme();

  return (
    <SidebarLayout mode={mode} onToggleMode={toggleMode}>
      <BillSplitterModule mode={mode} />
    </SidebarLayout>
  );
}
