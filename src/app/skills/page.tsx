import SidebarLayout from '@/components/templates/SidebarLayout';
import SkillsModule from '@/modules/skills';

export const metadata = {
  title: 'Skills | Monthawat Portfolio',
  description: 'Skills, languages, frameworks, and technologies used by Monthawat.',
};

export default function SkillsPage() {
  return (
    <SidebarLayout>
      <SkillsModule />
    </SidebarLayout>
  );
}
