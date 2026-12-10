import NumberGuessGame from "@/modules/mini-games/number-guess";

export default async function NumberGuessPage({
  searchParams,
}: {
  searchParams: Promise<{ room?: string | string[] }>;
}) {
  const { room } = await searchParams;
  const initialRoomCode = typeof room === "string" ? room.toUpperCase().slice(0, 6) : "";

  return <NumberGuessGame initialRoomCode={initialRoomCode} />;
}
