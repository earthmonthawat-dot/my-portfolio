import SidebarLayout from '@/components/templates/SidebarLayout';
import ContactModule from '@/modules/contact';

export const metadata = {
  title: 'Contact | Monthawat Portfolio',
  description: 'Get in touch with Monthawat for collaborations or opportunities.',
};

export default function ContactPage() {
  return (
    <SidebarLayout>
      <ContactModule />
    </SidebarLayout>
  );
}
