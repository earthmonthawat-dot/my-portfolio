import SidebarLayout from '@/components/templates/SidebarLayout';
import DrinkingGameModule from '@/modules/drinking-game';

export const metadata = {
  title: 'Drunk Deck 🍻 | Monthawat Portfolio',
  description: 'Interactive party card game based on the classic King\'s Cup rules.',
};

export default function DrinkingGamePage() {
  return (
    <SidebarLayout>
      <DrinkingGameModule />
    </SidebarLayout>
  );
}
