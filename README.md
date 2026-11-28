# NEXUS // PULSE — Progressive Web App (PWA) Starter Kit

Deploy your futuristic Weather, Live Radar, News (AU/World/VN/Sport), European Football, and UFC & World Boxing (Sydney AEDT) dashboard to **PC, laptop, iPhone, and iPad**.

## Files Included
- `index.html` — Self-contained NEXUS // PULSE dashboard with PWA hooks & live-feed hydration
- `manifest.json` — Web App Manifest for full-screen installation on iOS, iPadOS, Android & desktop
- `sw.js` — Offline-capable Service Worker
- `icons/icon-192.png` & `icons/icon-512.png` — Home Screen app icons
- `scripts/refresh-feeds.mjs` — Zero-dependency Node.js 20+ script to refresh Austral NSW weather & RSS feeds
- `.github/workflows/hourly-refresh.yml` — Automated hourly refresh workflow for GitHub Pages / Cloudflare Pages / Vercel

## Quickest Way to Go Live (Free)
### Option A: Cloudflare Pages or Netlify (1-Minute Drag & Drop)
1. Unzip `nexus-pulse-pwa.zip`.
2. Drag and drop the `nexus-pulse-pwa` folder into **Cloudflare Pages** or **Netlify Drop**.
3. Open your live HTTPS URL on PC, laptop, iPhone, or iPad.

### Option B: GitHub Pages + Automatic Hourly News & Weather Refresh
1. Create a new GitHub repository and upload all files inside `nexus-pulse-pwa/`.
2. In GitHub repo **Settings → Pages**, set Source to **Deploy from a branch** (`main`, `/root`).
3. In the **Actions** tab, enable workflows—`hourly-refresh.yml` will automatically run every hour, update `data/live-feed.json`, and push fresh headlines & Austral NSW weather to your live PWA.

## Install on iPhone & iPad (App-Like Full Screen)
1. Open your live PWA URL in **Safari** on iPhone or iPad.
2. Tap the **Share** button (square with upward arrow).
3. Tap **Add to Home Screen** → **Add**.
4. Launch **NEXUS PULSE** from your Home Screen like a native app.
