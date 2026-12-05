# ARC STUDY

A frontend-only study space with a YouTube player, browser-generated ambient sound, and a focus/break timer. No backend, database, accounts, or room sharing.

## Run locally

1. Install Node.js 20.19+ and npm.
2. Run `npm install`.
3. Run `npm run dev` and open the local URL printed by Vite.

## Deploy to Vercel

Push the whole project to GitHub, import the repository in Vercel, and deploy. The included `vercel.json` sets the Vite build and static output directory. No environment variables or database setup are needed.

Session name and video selection stay in the current browser tab. The focus timer and generated audio run locally in the browser. YouTube playback follows the platform's embed and autoplay rules.
