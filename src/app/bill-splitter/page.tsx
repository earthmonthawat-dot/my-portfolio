import SidebarLayout from "@/components/templates/SidebarLayout";
import BillSplitterModule from "@/modules/bill-splitter";

export const metadata = {
  title: "Bill Splitter | Monthawat Portfolio",
  description: "Split food and drink bills and generate a PromptPay transfer QR code.",
};

export default function BillSplitterPage() {
  return (
    <SidebarLayout>
      <BillSplitterModule />
    </SidebarLayout>
  );
}
