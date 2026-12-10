import LiveNumberGuess from "@/modules/mini-games/number-guess-live";

export default async function LiveNumberGuessPage({
  searchParams,
}: {
  searchParams: Promise<{ room?: string | string[] }>;
}) {
  const { room } = await searchParams;
  return <LiveNumberGuess initialCode={typeof room === "string" ? room.toUpperCase().slice(0, 6) : ""} />;
}
