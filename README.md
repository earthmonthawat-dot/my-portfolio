This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Realtime number-guessing game

The multiplayer game at `/mini-games/number-guess` uses Supabase Realtime public channels; it does not need database tables. To enable online rooms:

1. Create a Supabase project and make sure Realtime is enabled.
2. Add the project URL and its public anon/publishable key to `.env.local`:

   ```text
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   ```

3. Restart the Next.js server. For a deployed site, add the same variables to the hosting provider and redeploy.

The game also accepts the legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` variable. Never put a Supabase service-role or secret key in a `NEXT_PUBLIC_` variable. Players choose whether to set the puzzle or guess before joining; each room permits one puzzle setter, and the setter reveals answers manually. Play and score accumulation continue without a round limit or timer. Room state is temporary: the room creator's browser owns the game, so closing or refreshing it ends the room. This lightweight party-game implementation is not designed for prize play or cheat-resistant competition; use authenticated, server-validated storage for that.

Choose a mode at `/mini-games/number-guess/modes`. Both modes offer power-ups, an optional odd/even bonus after submitting a guess, and a random special rule every third round. The timed three-question mode uses process-local memory. Rooms may disappear on a cold start or when requests reach different server instances.

## Visitor logs

Visitors enter a display name once per browser before opening the site. The name is reused by games and stored with a random browser ID, pathname, and UTC timestamp in the visit log. Entries older than seven days are removed on access and during periodic cleanup.

Open `/visit-logs` with the name `sxdmanz` and the server-only `VISIT_LOG_ADMIN_KEY` passphrase. Use a persistent writable volume for `VISIT_LOG_PATH` (defaults to `.data/visits.json`) and run a single server process. The file store is intended for local or single-server hosting. Serverless or multi-instance hosting requires a shared persistent store.

## Drunk Deck online rooms

Open `/drinking-game/online` to create or join a room. The host shares the six-character code or the invite link. The server owns the deck and turn order. A reconnect in the same browser restores the existing seat from local storage. Rooms expire 24 hours after the last change.

For local multiplayer on the same Wi-Fi, run `npm run dev -- --hostname <LAN-IP>` and open the server's LAN address on the host and guest devices so the shared link points to an address reachable by the guests. The single-server store defaults to `.data/drunk-deck`. On a single self-hosted Node server, set `DRUNK_DECK_ROOM_DIRECTORY` to a persistent writable directory if needed.

For Vercel or another multi-instance deployment:

1. Apply [the Drunk Deck rooms schema](supabase/drunk-deck-rooms.sql) to the Supabase database.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and the server-only `SUPABASE_SERVICE_ROLE_KEY` in the deployment environment.
3. Deploy the app. The room API uses the database revision to prevent simultaneous requests from drawing two cards.

The online room shares mini-game instructions. Players run the activity in their group, and the current player marks it complete.
