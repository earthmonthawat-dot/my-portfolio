'use client';

import SidebarLayout from '@/components/templates/SidebarLayout';
import ContactModule from '@/modules/contact';
import { useAppTheme } from '@/theme/ThemeProvider';

export default function ContactPage() {
  const { mode, toggleMode } = useAppTheme();

  return (
    <SidebarLayout mode={mode} onToggleMode={toggleMode}>
      <ContactModule />
    </SidebarLayout>
  );
}
