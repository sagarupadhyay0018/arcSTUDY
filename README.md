# ARC STUDY

A minimalist collaborative study room. The frontend calls a small HTTP API and polls for room updates; no Socket.IO server is needed. Rooms are temporary. In local development, room data stays in the backend process memory.

## Run locally

1. Install Node.js 20.19+ and npm.
2. Run `npm install`.
3. Run `npm run dev`.
4. Open `http://localhost:5173`.

The Vite development server proxies `/api` requests to the Express server on port `3001`. `PORT` and `CLIENT_ORIGIN` can be set in the environment; defaults are shown in `.env.example`.

## Production

## Deploy to Vercel

Push the **whole project** to GitHub and import that repository in Vercel. `vercel.json` sets the Vite build and `dist` output, and `api/rooms.js` provides the serverless backend.

For collaborative rooms to persist across Vercel Functions, connect an Upstash Redis database to the Vercel project. The integration supplies `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`; redeploy after connecting it. Without those variables, the Vercel API returns a setup error rather than silently using per-function memory.

For a standalone production server, run `npm run build`, then start Express with `NODE_ENV=production npm start`. In PowerShell, set the variable with `$env:NODE_ENV = "production"` before `npm start`.

## Notes

- Redis rooms expire after 24 hours without activity; participant presence expires after 30 seconds without a poll.
- The room UI polls every five seconds for shared timer and participant updates.
- YouTube uses the official IFrame Player API; playback follows YouTube's embed and autoplay rules.
- Ambient sound is synthesized in the browser after a user selects a sound. Audio stops when they leave.
- The browser stores the display name locally to make joining shared rooms faster.
