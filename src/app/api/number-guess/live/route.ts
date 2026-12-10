import { playLiveGame } from "@/lib/number-guess-live";

export async function POST(request: Request) {
  const input = await request.json().catch(() => null);
  const { status, body } = playLiveGame(input);
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
