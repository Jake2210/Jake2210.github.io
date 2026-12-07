# Fonterra Shift & Season Finish Tracker (PWA)

A mobile-first Progressive Web App built for a 4-on / 4-off (2 Days 6am–6pm, 2 Nights 6pm–6am, 4 Off) annualised hours roster.

## Files Included
- `index.html` — Full application (Dashboard, Roster Calendar, Edit History, Backup/Restore).
- `manifest.json` — PWA metadata for Chrome Android installation.
- `sw.js` — Service worker for offline access and clean updates.
- `icon-192.png` & `icon-512.png` — Home screen app icons.

## How to Upload to GitHub & Install on Galaxy S26 Ultra
1. Create a new repository on GitHub (e.g., `fonterra-shift-tracker`).
2. Upload **all 5 files** (`index.html`, `manifest.json`, `sw.js`, `icon-192.png`, `icon-512.png`) directly into the root of the repository.
3. Go to **Settings → Pages**, select **Deploy from a branch**, pick `main` / `/ (root)`, and click **Save**.
4. Open your live GitHub Pages URL in **Chrome** on your Samsung Galaxy S26 Ultra.
5. Tap **⋮ (top right) → Add to Home screen → Install**.
6. Use the **App & Backup → Save Data File (.json)** button anytime to save your progress externally so future GitHub code updates never reset your numbers.
