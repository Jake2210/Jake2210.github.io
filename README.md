# Fonterra Season Shift Tracker (PWA)

A mobile-first Progressive Web App (PWA) built to track your **4-on / 4-off (12.3h)** annualised hours, annual leave finish dates, overtime/extra shifts, and full edit history.

## Features Included
- **Automatic Roster Deduction:** Anchored to your last completed 4th dayshift (`Sunday, 6 Dec 2026`). Every future rostered dayshift automatically deducts `12.3` hours when you open the app.
- **Dual Finish Date Projections:** Shows both your **June 5, 2027** finish date (including your `319` hours of annual leave) and your full-work finish date (`July 26, 2027`).
- **Hour Completion Chart:** Live doughnut chart and progress bar tracking `906.6` completed hours against your `2,325` annualised target.
- **Extra Hours & Leave Logging:** Add extra overtime hours, extra shifts, annual leave taken, or missed shifts and immediately see your updated finish date.
- **Editable Balances & Edit History Tab:** Edit or delete any historical entry or directly adjust your remaining hours / annual leave at any time.
- **External Save File Persistence:** Supports Chrome's File System Access API (`Link Auto-Save File`) plus JSON Export/Import so your progress lives in an external file and survives app updates.

## How to Host on GitHub & Install on Your Galaxy S26 Ultra
1. Create a new repository on [GitHub](https://github.com) (e.g., `shift-tracker`).
2. Upload all files from this folder (`index.html`, `styles.css`, `app.js`, `manifest.json`, `sw.js`, `icon.svg`, `icon-192.png`, `icon-512.png`).
3. Go to **Settings -> Pages** in your GitHub repo, set **Source** to `Deploy from a branch`, select `main` / `/ (root)`, and click **Save**.
4. Open your `https://<your-username>.github.io/shift-tracker/` URL in **Chrome on your S26 Ultra**.
5. Tap the **three-dot menu (⋮) -> Add to Home screen -> Install** to install it as a standalone app with its custom icon.
6. Open the **Balances & File** tab inside the app and tap **Link Auto-Save File on Device** (or **Export Save File**) to store your data in a separate `.json` file.