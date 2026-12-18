import { requireVerifiedAccount } from "@/lib/account-server";
import { playLiveGame } from "@/lib/number-guess-live";

export async function POST(request: Request) {
  const input = await request.json().catch(() => null);
  const denied = await requireVerifiedAccount(request);
  if (denied) return denied;
  const { status, body } = playLiveGame(input);
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
