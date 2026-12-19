import DrunkDeckOnline from "@/modules/drinking-game/online";

export default async function OnlineDrunkDeckPage({
  searchParams,
}: {
  searchParams: Promise<{ room?: string | string[] }>;
}) {
  const { room } = await searchParams;
  return <DrunkDeckOnline initialCode={typeof room === "string" ? room : ""} />;
}
