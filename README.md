# FlowForge Chat Proxy

Tiny Express server that sits between the FlowForge AI app and Anthropic's
API, so the API key never ships inside the APK.

## Deploy to Render (free)

1. Push this folder to a GitHub repo (already done for you if you're
   reading this after I set it up — check with your assistant).
2. In the [Render dashboard](https://dashboard.render.com): **New →
   Web Service** → connect the `flowforge-chat-proxy` repo.
3. Settings:
   - **Root directory**: leave blank (this folder *is* the repo root)
   - **Build command**: `npm install`
   - **Start command**: `npm start`
   - **Instance type**: Free
4. Add two environment variables (Render dashboard → Environment):
   - `ANTHROPIC_API_KEY` — your key from console.anthropic.com
   - `APP_SECRET` — any random string you make up (e.g. mash the keyboard).
     This is a basic shared secret so random people who find your Render
     URL can't spend your API credits. Not bulletproof (it ships inside
     the APK too, so it's deterrence, not real security) — rotate it if
     you ever suspect it's leaked, and update the app to match.
5. Deploy. Render gives you a URL like
   `https://flowforge-chat-proxy.onrender.com`.
6. Give that URL + the `APP_SECRET` value to your assistant to wire into
   the Flutter app (`lib/services/llm_chat_service.dart`).

Note: Render's free tier spins the service down after ~15 minutes of no
traffic and takes a few seconds to wake back up on the next request — the
app's chat screen shows a "thinking…" state so this is barely noticeable.

## Run locally

```bash
npm install
ANTHROPIC_API_KEY=sk-ant-... APP_SECRET=devsecret npm start
```

Then `curl -X POST localhost:3000/chat -H "content-type: application/json" -H "x-app-secret: devsecret" -d "{\"message\":\"hi\"}"`.
