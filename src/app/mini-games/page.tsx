import SidebarLayout from "@/components/templates/SidebarLayout";
import MiniGamesModule from "@/modules/mini-games";

export const metadata = {
  title: "Mini Games | Monthawat Portfolio",
  description: "Choose and play party mini games without drawing cards.",
};

export default function MiniGamesPage() {
  return (
    <SidebarLayout>
      <MiniGamesModule />
    </SidebarLayout>
  );
}
