# Sideboard

Sideboard is a private multiplayer game hub. Linebound is the first game.

## Run locally

Use Node.js 24. Run `npm ci` followed by `npm run dev`, then open [localhost:3000](http://localhost:3000). To join as a friend, use a separate browser profile or private window. Local development uses SQLite by default. Set `DATABASE_URL` and run `npm run migrate` to use Postgres.

Sideboard requires a shared sign-in as `admin`. The server verifies the password using the salted scrypt hash in `auth.ts`. Sessions last 24 hours and expire when the server restarts. Each player still chooses a name when joining a room.

Run `npm test` for rules tests and `npm run build` to check the production build. Set `TEST_APP_PASSWORD` in your shell to the shared password, then run `node tests/smoke.mjs` after building to verify the sign-in and play full scripted matches over WebSockets.

The interface uses Tailwind CSS and native HTML controls wrapped in React components. New Linebound matches use individual card SVGs in `public/linebound/cards` from [Austin Gabriel’s Public Domain and CC0 Playing Cards](https://github.com/AustinGabriel/Public-Domain-and-CC0-Playing-Cards/tree/3765067c32fcef42a30e87022332db729658e7cd). The upstream license is bundled with the artwork. Matches started with the symbol deck keep their original cards and rules.

Next.js routes live in `app`. Frontend code lives in `features`, grouped by catalog, game details, rooms, and Linebound. Room requests and types live with the rooms feature, and each game keeps its board and match UI in its own feature.

## Deploy on Render

Connect this repository as a Render Blueprint. Set `DATABASE_URL` to the connection string for a dedicated Neon database. The start command runs the idempotent schema migration, then starts the Next.js and WebSocket server. The health check verifies that the room table is accessible. Use one service instance so both players receive room events from the same process. Set `APP_ORIGIN` to the public HTTPS origin if a custom proxy changes the incoming Host header.
