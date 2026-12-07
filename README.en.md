# DroidZone — Automatic App & Game Importer

DroidZone automatically discovers Android apps and games from official open sources, organizes them into categories, and publishes them to your website every day. No database, no paid services, no manual data entry.

**What you get:**
- Daily automatic import (GitHub Actions, free)
- Website that displays imported apps/games automatically (homepage, apps, games, search, categories, related)
- Arabic + English, RTL/LTR, dark mode, SEO, ad slots
- Import status panel (last import, counts, errors)

---

## 1. How it works (simple overview)

```
F-Droid index-v2.json ──┐
GitHub REST API ────────┼─► scripts/import-apps.js ─► src/data/apps.json
Official feeds (opt.) ──┘                              src/data/games.json
                                                       src/data/import-status.json
                                                                │
GitHub Actions (daily 04:17 UTC) ── runs importer ── commits JSON ──► Netlify redeploys (Git integration)
```

- **Metadata only.** The importer never downloads, mirrors, or rehosts APK files.
- **Download policy:** `downloadUrl` is always `null`. The website links to the official source (F-Droid page or GitHub repo) so users download safely from the original publisher. `downloadPermission` stays `"unknown"` unless you manually set it.
- **Google Play:** used only as a destination link when a source provides one. We never scrape APKMirror/APKPure and never assume the Play Store API gives public catalog access.

### Sources (in priority order)

| Priority | Source | What it provides |
|---|---|---|
| 1 — PRIMARY | [F-Droid](https://f-droid.org/docs/All_our_APIs/) `index-v2.json` | Name, description (EN + AR when available), icon, screenshots, categories, developer, version, size, min Android, update date, official page URL |
| 2 — SECONDARY | [GitHub REST API](https://docs.github.com/en/rest) | Public open-source Android repos + latest Release (name, description, version, date, repo URL) |
| 3 — TERTIARY | Official developer feeds (RSS/JSON) | Only where automated access is permitted. **Disabled by default.** |

---

## 2. Quick start (run it yourself)

Requires **Node.js 18+** (no `npm install` needed — zero dependencies).

```bash
# Preview what would be imported (no files written)
npm run import:dry

# Import for real (uses scripts/sources.json)
npm run import

# Quick test with only 50 packages
npm run import:limit50

# Validate the generated JSON
npm run validate
```

The importer prints a simple summary, e.g.:

```
--- DroidZone import summary ---
Apps: 934 | Games: 66
Added: 950 | Updated: 0 | Skipped: 50 | Errors: 0
  - F-Droid: ok (1000)
  - GitHub: ok (11)
  - Official developer feeds: disabled
Last successful import: 2026-12-04T02:03:59.057Z
```

---

## 3. Configuration — `scripts/sources.json`

This is the **only file you need to edit** to control sources. No code changes.

### Turn a source on/off

```json
"sources": {
  "fdroid": { "enabled": true },
  "github": { "enabled": true },
  "officialFeeds": { "enabled": false }
}
```

Set `"enabled": false` to disable a source. Disabled sources are skipped and their existing data is kept.

### Change how many F-Droid packages to import

```json
"settings": {
  "maxPackagesPerSource": 1000
}
```

- `1000` (default) = 1000 most recently updated packages. Keeps the site fast and free-tier friendly (~4–5 MB JSON).
- `0` = import **all** packages (~5000, ~17 MB JSON). Only use this if you really want everything.

### Add/remove GitHub repositories

```json
"github": {
  "enabled": true,
  "repositories": [
    { "repo": "TeamNewPipe/NewPipe", "contentTypeHint": "app", "categoryHint": "Multimedia" },
    { "repo": "00-Evan/shattered-pixel-dungeon", "contentTypeHint": "game", "categoryHint": "Adventure" }
  ]
}
```

- `repo`: `owner/name` of a public Android repo.
- `contentTypeHint`: `"app"` or `"game"` (helps classification; the importer still checks topics).
- `categoryHint`: one of the allowed categories (see §5).

To add a repo, copy a line and change the values. To remove one, delete its line.

### Add an official developer feed (optional)

Only add feeds where automated access is permitted. Keep `enabled: false` unless you have permission.

```json
"officialFeeds": {
  "enabled": true,
  "feeds": [
    {
      "name": "Example Developer",
      "url": "https://example.com/feed.xml",
      "websiteUrl": "https://example.com",
      "contentTypeHint": "app",
      "categoryHint": "Tools"
    }
  ]
}
```

Supports RSS (`<item><title><link><description>`) and JSON (`[{name,url,description}]`).

---

## 4. Data files

| File | Contents |
|---|---|
| `src/data/apps.json` | Imported applications |
| `src/data/games.json` | Imported games |
| `src/data/import-status.json` | Last import time, counts, per-source status |

Every entry follows this structure (missing data is `""` or `null`, never invented):

```json
{
  "id": "com-example-app",
  "packageName": "com.example.app",
  "name": "Example App",
  "nameAr": "",
  "developer": "Example Dev",
  "description": "English description…",
  "descriptionAr": "Arabic description when available…",
  "icon": "https://f-droid.org/repo/…",
  "screenshots": ["https://f-droid.org/repo/…"],
  "category": "Tools",
  "version": "1.2.3",
  "fileSize": "12.2 MB",
  "minimumAndroid": "Android 8.0 (API 26)",
  "updatedAt": "2026-12-01T00:00:00.000Z",
  "sourceName": "F-Droid",
  "sourceUrl": "https://f-droid.org/packages/com.example.app/",
  "storeUrl": "https://f-droid.org/packages/com.example.app/",
  "downloadUrl": null,
  "downloadPermission": "unknown",
  "contentType": "app",
  "featured": false,
  "importedAutomatically": true
}
```

Arabic and English are kept separate (`description` / `descriptionAr`, `name` / `nameAr`). The website shows Arabic when the visitor picks Arabic and Arabic text exists, otherwise English.

---

## 5. Categories

**Apps:** Tools, Productivity, Education, Communication, Photography, Multimedia, Security, Lifestyle, Personalization

**Games:** Action, Adventure, Arcade, Puzzle, Racing, Strategy, Simulation, Casual

Classification uses source metadata (F-Droid categories, GitHub topics/hints). An app is only marked as a game when a category contains “Game” (excluding “Game Helper”) or a GitHub hint/topic says so. Unknown apps fall back to `Tools`, unknown games to `Casual`.

---

## 6. Manual edits (preserved automatically)

You can edit `apps.json` / `games.json` by hand. The importer preserves:

- **`featured: true`** — never overwritten. Set it to feature an app on the homepage.
- **`descriptionAr` / `nameAr`** — once set (imported or typed by you), never overwritten. To refresh Arabic from the source, delete the field and re-run the importer.
- **`category`** — preserved when you also set `"manualCategory": true`.
- **Screenshots** — kept when the new import has none.

Example:

```json
{
  "id": "com-example-app",
  "featured": true,
  "descriptionAr": "وصف عربي كتبته يدويًا…",
  "category": "Tools",
  "manualCategory": true
}
```

---

## 7. Automatic scheduling (GitHub Actions)

File: `.github/workflows/auto-import.yml`

- **Schedule:** daily at `04:17 UTC` (`cron: '17 4 * * *'`). All GitHub cron times are UTC.
- **Manual run:** Actions tab → *Auto Import* → *Run workflow* (`workflow_dispatch`).
- **What it does:** checks out the repo → runs `node scripts/import-apps.js` (with `GITHUB_TOKEN` for higher API limits) → validates JSON → commits **only if files changed** → pushes to the default branch.
- **Permissions:** `contents: write` only, using the built-in `GITHUB_TOKEN`. No paid services, no extra secrets needed.
- **Netlify:** connect the repo in Netlify (New site from Git). When the workflow pushes, Netlify redeploys automatically. No deploy hook or extra step needed.

### Test the workflow

1. Push this repo to GitHub.
2. Go to **Actions → Auto Import → Run workflow**.
3. Wait for it to finish (green check).
4. Check `src/data/import-status.json` — `lastSuccessfulImport` should be fresh.
5. Check Netlify — a new deploy should have started.

---

## 8. Deploy to Netlify

1. Push to GitHub.
2. Netlify → **Add new site → Import an existing project → GitHub** → pick this repo.
3. Build settings: **Build command:** *(leave empty)*, **Publish directory:** `.` (already in `netlify.toml`).
4. Deploy. Your site is live.

The site is plain HTML/CSS/JS — no build step, works on the free tier.

---

## 9. Website features

- **Pages:** `index.html` (homepage), `apps.html`, `games.html`, `app.html?id=…` (details + related)
- **Search:** live filter by name, developer, package, category, description (EN/AR)
- **Categories:** filter chips + sort (newest/oldest/name) + “Load more” pagination
- **Languages:** EN (LTR) / AR (RTL) toggle, persisted in the browser
- **Dark mode:** toggle + respects system preference
- **SEO:** meta/OG tags, JSON-LD, `robots.txt`, `sitemap.xml`
- **Ads:** dashed “Advertisement” slots in the HTML — replace the placeholder with your ad network code (e.g. AdSense). Search for `ad-slot` in the HTML files.
- **Import status:** shown on homepage/apps/games from `import-status.json`

---

## 10. Failure protection (what happens when things break)

- **One source fails → others still import.** Data from the failed source is kept unchanged.
- **All sources fail → data files are not overwritten.** Only the status file is updated (with the error), and the run exits with code 1.
- **Retries:** temporary network errors retry up to 3 times with backoff. Rate limits fail fast (no hanging) and are recorded in the status.
- **Validation:** malformed records (missing name/id, bad URLs, bad content type) are rejected and counted as skipped. Duplicate package IDs are prevented.
- **Last successful import** is only updated when at least one source succeeds.

---

## 11. Testing (done before delivery)

All tests were run against **live source data**:

- ✅ F-Droid import with real `index-v2.json` (50-package test, then 1000-package production import: 934 apps + 66 games)
- ✅ GitHub import with real REST API (11/12 repos succeeded; 1 invalid repo correctly recorded as error without stopping others)
- ✅ JSON validation (parse + required fields + duplicate check)
- ✅ Duplicate detection (second run: Added 0, Updated 0, Skipped 50 — idempotent)
- ✅ Manual-edit preservation (`featured`, `descriptionAr`, `manualCategory` survive re-import)
- ✅ Failed-source handling (bad URL → data files unchanged, status shows error, exit code 1)
- ✅ Screenshot limit (max 6), download policy (`downloadUrl: null`, `downloadPermission: "unknown"` for all records)
- ✅ Workflow YAML syntax + schedule/manual triggers configured
- ✅ Website renders from generated JSON (homepage, lists, detail, search, categories)

> **Note on GitHub rate limits:** unauthenticated local runs are limited to 60 requests/hour. If you hit the limit locally, the GitHub source will show an error in the status but F-Droid will still import. In GitHub Actions, `GITHUB_TOKEN` raises the limit to 5000/hour, so GitHub imports normally there. The first Actions run will add the GitHub entries.

---

## 12. Troubleshooting

| Problem | Fix |
|---|---|
| GitHub shows “rate limit” locally | Normal without a token. Run via Actions (token included) or wait for the hourly reset. |
| Importer hangs | It shouldn’t — rate limits fail fast. Check your network / F-Droid reachability. |
| Site shows “Loading…” forever | Open the browser console. Usually the JSON files are missing — run `npm run import` first. |
| Want ALL F-Droid packages | Set `maxPackagesPerSource` to `0` in `sources.json` (site will be slower/heavier). |
| Want to disable a source | Set its `enabled` to `false` in `sources.json`. |

---

## 13. File structure

```
.
├── index.html / apps.html / games.html / app.html
├── assets/style.css / assets/app.js
├── scripts/import-apps.js      # importer (Node.js, zero dependencies)
├── scripts/sources.json        # ← edit this to control sources
├── src/data/apps.json          # generated
├── src/data/games.json         # generated
├── src/data/import-status.json # generated
├── .github/workflows/auto-import.yml
├── netlify.toml
└── README.md (this file)
```

Good luck with DroidZone! 🤖
