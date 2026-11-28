<div align="center">

# STATGRAPH

**Zero-Server Personal Data & Aesthetic Analytics Studio**  
Analyze your **Chess.com**, **Letterboxd**, and **GitHub** data directly in the browser — generate 5-axis DNA profiles, deep telemetry reports, and lossless **3× PNG** editorial posters.

[![Live Demo](https://img.shields.io/badge/Live-statgraph.pages.dev-111114?style=flat-square&logo=cloudflarepages&logoColor=white)](https://statgraph.pages.dev)
[![Android APK](https://img.shields.io/badge/Download-Android%20APK-34D399?style=flat-square&logo=android&logoColor=black)](https://github.com/AmhetCnaa/statgraph/raw/main/releases/statgraph.apk)
[![React 19](https://img.shields.io/badge/React-19-18181C?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-18181C?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind-v4-18181C?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)

</div>

---

## Highlights

- **100% Client-Side Privacy:** All PGN parsing, Letterboxd ZIP/CSV extraction, and poster rendering run locally in your browser.
- **3 Integrated Engines:**
  - **Chess.com:** Last 3 months PGN telemetry, Elo trajectory sparkline, 5-axis Player DNA, Tilt & Momentum analysis, Opponent Elo brackets, Game Length grit, Castling style, White/Black 1st move repertoire, Head-to-Head rivals, **VS Mode** comparison, and recent games log.
  - **Letterboxd:** Instant username preview (RSS via Cloudflare Pages Function) + full local `.zip` / `.csv` archive parser, Cinephile Archetype, 5-axis Cinephile DNA, Classic vs. Modern split, 0.5–5.0 histogram, Decade map, Seasonal & Weekly rhythm, and viewing streaks.
  - **GitHub:** Public repos, star/fork impact, language breakdown, 5-axis Developer DNA, and top repositories.
- **Poster Studio (3× PNG / JSON / Markdown):** Export `4:5` Editorial Posters or `9:16` Stories in *Obsidian*, *Paper*, or *Noir* themes — switchable between Summary and 5-Axis DNA views.
- **Native-Like Experience:** Bilingual **TR / EN** sliding toggle, `⌘K / Ctrl+K` Command Palette, shareable profile URLs (`?module=chess&user=amhetcna`), mobile floating bottom dock, and an installable **Android APK**.

---

## Android App

Download and install directly on Android:

👉 **[Download `statgraph.apk`](https://github.com/AmhetCnaa/statgraph/raw/main/releases/statgraph.apk)**

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 6 |
| Styling | Tailwind CSS v4, Lucide Icons |
| Parsing | `papaparse`, `jszip`, custom PGN & RSS parsers |
| Export | `html-to-image` (3× pixelRatio PNG), JSON, Markdown |
| Mobile | Capacitor Android |
| Hosting | Cloudflare Pages + Pages Functions (`functions/api/letterboxd.ts`) |

---

## Local Development

```bash
git clone https://github.com/AmhetCnaa/statgraph.git
cd statgraph
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

---

## Developer

Built by **[@amhetcnaa](https://github.com/amhetcnaa)** · Follow on Instagram **[@amhetcna](https://instagram.com/amhetcna)**
