import SidebarLayout from '@/components/templates/SidebarLayout';
import ProjectsModule from '@/modules/projects';

export const metadata = {
  title: 'Projects | Monthawat Portfolio',
  description: 'Showcase of development projects built by Monthawat.',
};

export default function ProjectsPage() {
  return (
    <SidebarLayout>
      <ProjectsModule />
    </SidebarLayout>
  );
}
