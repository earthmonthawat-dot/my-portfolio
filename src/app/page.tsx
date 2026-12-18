'use client';

import SidebarLayout from '@/components/templates/SidebarLayout';
import HomeModule from '@/modules/home';
import { useAppTheme } from '@/theme/ThemeProvider';

export default function Home() {
  const { mode, toggleMode } = useAppTheme();

  return (
    <SidebarLayout mode={mode} onToggleMode={toggleMode}>
      <HomeModule mode={mode} />
      <footer className="flex flex-wrap justify-center gap-4 py-6 text-sm">
        <a href="/privacy.html">นโยบายความเป็นส่วนตัว</a>
        <a href="/terms.html">ข้อกำหนดการใช้งาน</a>
      </footer>
    </SidebarLayout>
  );
}
