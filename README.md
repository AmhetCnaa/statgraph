<div align="center">

<br />

# S T A T G R A P H

**Personal Data & Aesthetic Analytics Studio**

Turn your **Chess.com**, **Letterboxd**, and **GitHub** activity into 5-axis DNA profiles,  
deep telemetry dashboards, and lossless **3× PNG** editorial posters — 100% client-side.

<br />

[![Live App](https://img.shields.io/badge/WEB_APP-statgraph.pages.dev-09090B?style=for-the-badge&logo=cloudflarepages&logoColor=F4F4F5)](https://statgraph.pages.dev)
&nbsp;
[![Android APK](https://img.shields.io/badge/ANDROID-Download_APK-34D399?style=for-the-badge&logo=android&logoColor=09090B)](https://github.com/AmhetCnaa/statgraph/raw/main/releases/statgraph.apk)

<br />

`React 19` · `TypeScript` · `Tailwind CSS v4` · `Capacitor Android` · `Cloudflare Pages`

<br />

</div>

---

## Why STATGRAPH?

Most profile trackers stop at surface-level counters. **STATGRAPH** parses raw PGN archives, full Letterboxd exports, and GitHub repositories directly in your browser to uncover behavioral patterns, streaks, and DNA scores — wrapped in a calm, monochrome studio interface.

- **Zero-Server Privacy** — Your ZIP/CSV archives and API payloads never touch a database.
- **Bilingual by Design** — Instant sliding **TR / EN** language switch across the entire app.
- **Desktop & Mobile Native Feel** — `⌘K / Ctrl+K` command palette on desktop, floating bottom dock on mobile, plus an installable Android APK.
- **Shareable Links** — Open any profile directly via URL parameters (`?module=chess&user=amhetcna`).

---

## Modules at a Glance

| Module | Data Source | Signature Insights |
| :--- | :--- | :--- |
| **Chess.com** | Public API (Last 3 Months PGN) | Elo sparkline, 5-Axis Player DNA, Tilt & Momentum, Castling & Combat chaos, Opening ECO stats, **VS Mode** |
| **Letterboxd** | Username RSS (~50) or Full `.zip`/`.csv` | Cinephile Archetype, 5-Axis DNA, Classic vs. Modern split, 0.5–5.0 histogram, Decade & Seasonal maps, Streaks |
| **GitHub** | Public REST API | Star & Fork impact, Language breakdown, 5-Axis Developer DNA, Top repositories |
| **Poster Studio** | Live Client Renderer (`3×`) | `4:5` Editorial Poster & `9:16` Story · *Obsidian*, *Paper*, *Noir* themes · **PNG**, **JSON**, **Markdown** export |

<details>
<summary><strong>Explore the full list of computed metrics</strong></summary>

<br />

- **Chess.com Telemetry:** Bullet/Blitz/Rapid current & peak Elo, net 3-month Elo delta, best victory, biggest & worst Elo upset, longest win/loss streaks, average accuracy & peak accuracy, average moves (White vs. Black), captures & checks per game, opponent Elo brackets (`-50` / `±50` / `+50`), game length grit (`<20` / `20–40` / `40+`), time-of-day & day-of-week win rates, White & Black 1st-move repertoires, head-to-head rivals, and an 8-game log.
- **Letterboxd Telemetry:** Total films, average/median/mode rating, standard deviation (`σ`), half-star usage %, `4.0★+` vs. `2.0★-` ratios, average release year & film age, archive year span, estimated watch hours, longest consecutive-day streak, binge day record, yearly/seasonal/weekly rhythm, and top/lowest rated picks.
- **GitHub Telemetry:** Public repos, total stars & forks, followers, account age, language distribution, top 5 starred repos, and 5-axis Developer DNA.

</details>

---

## Architecture

```text
statgraph/
├── functions/api/letterboxd.ts   # Cloudflare Pages Function (RSS CORS proxy)
├── releases/statgraph.apk        # Pre-built Android APK (Capacitor)
└── src/
    ├── components/               # Header, Mobile Dock, PosterStudio, CommandPalette, SideDrawer, SplashScreen
    ├── engines/
    │   ├── chess/                # Chess.com API, PGN parser, DNA & VS Mode
    │   ├── letterboxd/           # JSZip/PapaParse/RSS parsers & Cinephile DNA
    │   └── github/               # GitHub REST engine & Developer DNA
    ├── i18n.ts                   # TR / EN dictionary
    └── types/studio.ts           # Shared Poster Studio contracts
```

---

## Quick Start

```bash
git clone https://github.com/AmhetCnaa/statgraph.git
cd statgraph
npm install
npm run dev
```

Build for production (Cloudflare Pages):

```bash
npm run build
```

---

<div align="center">

Built by **[@amhetcnaa](https://github.com/amhetcnaa)** &nbsp;·&nbsp; Follow on Instagram **[@amhetcna](https://instagram.com/amhetcna)**

</div>
