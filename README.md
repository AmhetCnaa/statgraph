<div align="center">

<img src="./assets/banner.svg" alt="STATGRAPH Banner" width="100%" />

<br />
<br />

[![Live App](https://img.shields.io/badge/WEB_APP-statgraph.pages.dev-09090B?style=for-the-badge&logo=cloudflarepages&logoColor=F4F4F5)](https://statgraph.pages.dev)
&nbsp;
[![Android APK](https://img.shields.io/badge/ANDROID-Download_APK-34D399?style=for-the-badge&logo=android&logoColor=09090B)](https://github.com/AmhetCnaa/statgraph/raw/main/releases/statgraph.apk)
&nbsp;
[![TR / EN](https://img.shields.io/badge/LANG-TR_%7C_EN-18181C?style=for-the-badge)](https://statgraph.pages.dev)

<br />

</div>

---

## Overview

**STATGRAPH** is a zero-server, 100% client-side personal analytics and editorial poster studio.  
Instead of showing surface-level counters, it parses raw **Chess.com PGN archives**, **Letterboxd ZIP/CSV exports**, and **GitHub repositories** directly in your browser to reveal 5-axis DNA profiles, behavioral patterns, and lossless **3× PNG** posters.

| Pillar | What It Means |
| :--- | :--- |
| **Zero-Server Privacy** | ZIP/CSV files and API responses are parsed in browser memory — nothing is stored. |
| **Deep Telemetry** | 30+ computed metrics across chess, cinema, and open-source coding. |
| **Poster Studio** | Export `4:5` Editorial Posters or `9:16` Stories in *Obsidian*, *Paper*, or *Noir* (`3× PNG`, `JSON`, `Markdown`). |
| **Native Experience** | Sliding **TR / EN** toggle, `⌘K / Ctrl+K` Command Palette, shareable URLs, mobile bottom dock, and an Android APK. |

---

## Data Flow Architecture

```mermaid
flowchart LR
    A[Chess.com Public API] -->|Last 3 Mo PGN| E[Client-Side Engines]
    B[Letterboxd ZIP / CSV / RSS] -->|JSZip + PapaParse| E
    C[GitHub REST API] -->|Repos + Languages| E

    E --> F[5-Axis DNA & Telemetry]
    F --> G[Interactive Dashboard]
    F --> H[Poster Studio]

    H --> I[3x Lossless PNG]
    H --> J[JSON / Markdown]
```

---

## Feature Breakdown

<table>
  <tr>
    <td valign="top" width="33%">
      <h3>Chess.com Engine</h3>
      <ul>
        <li>Bullet / Blitz / Rapid Elo &amp; 3-month SVG sparkline</li>
        <li><strong>5-Axis Player DNA</strong> (Aggression, Endgame, Clock, Giant Killer, Resilience)</li>
        <li><strong>VS Mode</strong> side-by-side player comparison</li>
        <li>Tilt &amp; Momentum (after-win vs. after-loss %)</li>
        <li>Castling preference, captures &amp; checks per game</li>
        <li>White &amp; Black 1st-move repertoires + ECO openings</li>
        <li>Opponent Elo brackets, game length grit &amp; 8-game log</li>
      </ul>
    </td>
    <td valign="top" width="33%">
      <h3>Letterboxd Engine</h3>
      <ul>
        <li>Instant username lookup via RSS (~50 films)</li>
        <li>Full local <code>.zip</code> / <code>.csv</code> archive parser</li>
        <li><strong>Cinephile Archetype</strong> &amp; <strong>5-Axis DNA</strong></li>
        <li>Classic (&lt;2000) vs. Modern (2000+) balance</li>
        <li>0.5–5.0 histogram, median, mode &amp; std dev (<code>σ</code>)</li>
        <li>Decade, Seasonal, Yearly &amp; Weekly rhythm</li>
        <li>Watch hours, longest streak &amp; binge day record</li>
      </ul>
    </td>
    <td valign="top" width="33%">
      <h3>GitHub &amp; Studio</h3>
      <ul>
        <li>Total stars, forks, followers &amp; public repos</li>
        <li>Language distribution across original repos</li>
        <li><strong>5-Axis Developer DNA</strong></li>
        <li>Top 5 starred repository showcase</li>
        <li><strong>Poster Studio:</strong> <code>4:5</code> &amp; <code>9:16</code> formats</li>
        <li>Switchable <strong>Summary</strong> / <strong>5-Axis DNA</strong> poster view</li>
        <li>Direct <code>3× PNG</code>, <code>JSON</code> &amp; <code>.md</code> exports</li>
      </ul>
    </td>
  </tr>
</table>

---

## Android App

Install STATGRAPH directly on your Android device with the pre-built Capacitor APK:

👉 **[Download `releases/statgraph.apk`](https://github.com/AmhetCnaa/statgraph/raw/main/releases/statgraph.apk)**

---

## Quick Start

```bash
git clone https://github.com/AmhetCnaa/statgraph.git
cd statgraph
npm install
npm run dev
```

Build for Cloudflare Pages (`dist/` + `functions/api/letterboxd.ts`):

```bash
npm run build
```

---

<div align="center">

Built by **[@amhetcnaa](https://github.com/amhetcnaa)** &nbsp;·&nbsp; Follow on Instagram **[@amhetcna](https://instagram.com/amhetcna)**

</div>
