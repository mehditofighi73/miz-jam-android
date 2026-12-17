# Android build notes

- The app is a single-device local party game. Player data and scores are stored in localStorage through Zustand.
- Android builds use TanStack Start SPA mode and prerender the shell to `.vercel/output/static/index.html`; the Vercel web deployment keeps its existing SSR behavior.
- Capacitor app ID: `ir.mehdi.mizejam`; display name: `میز جام`.
- `build:android` runs Vite without the database migration step. No database or Cloudflare service is required for the local game.
- GitHub Actions creates an Android Release variant, aligns it, and signs it with the permanent JKS stored only in repository Actions secrets.
- Never commit a keystore, passwords, signing config, or generated APK to the public source tree.
- WebRTC multiplayer is not enabled: the `/api/rtc` signaling relay is not implemented in this source snapshot.
