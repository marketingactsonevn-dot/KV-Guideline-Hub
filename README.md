# KV.ARCHIVE — Unified Multi-Brand KV & Design Guideline Console

Official unified KV & Design Guideline console for **hince** (45 dossiers) and **BBIA** (60 dossiers) — built on **actsone.production v1.0** with **Astro 7 + Svelte 5 + TypeScript** for both Art Directors and Zero-JS AI Agents.

- **Studio Hub Launcher:** https://marketingactsonevn-dot.github.io/
- **Live Portal (GitHub Pages):** https://marketingactsonevn-dot.github.io/KV-Guideline-Hub/
- **hince Portal:** https://marketingactsonevn-dot.github.io/KV-Guideline-Hub/hince/
- **BBIA Portal:** https://marketingactsonevn-dot.github.io/KV-Guideline-Hub/bbia/

## AI Agent Entrypoints (Strict Per-Brand Isolation)
| Endpoint | Purpose |
|---|---|
| [`/brands.json`](https://marketingactsonevn-dot.github.io/KV-Guideline-Hub/brands.json) | Root multi-brand discovery registry |
| [`/llms.txt`](https://marketingactsonevn-dot.github.io/KV-Guideline-Hub/llms.txt) | Root `llmstxt.org` index |
| [`/brands/hince/llms.txt`](https://marketingactsonevn-dot.github.io/KV-Guideline-Hub/brands/hince/llms.txt) · [`agents.json`](https://marketingactsonevn-dot.github.io/KV-Guideline-Hub/brands/hince/agents.json) | Isolated **hince** machine index & shade/alias lookup |
| [`/brands/bbia/llms.txt`](https://marketingactsonevn-dot.github.io/KV-Guideline-Hub/brands/bbia/llms.txt) · [`agents.json`](https://marketingactsonevn-dot.github.io/KV-Guideline-Hub/brands/bbia/agents.json) | Isolated **BBIA** machine index & shade/alias lookup |

## Offline AI Design Kits (GitHub Releases)
- [`hince-KV-Guideline-Kit-v4.zip`](https://github.com/marketingactsonevn-dot/KV-Guideline-Hub/releases/download/v4-20261202/hince-KV-Guideline-Kit-v4.zip)
- [`BBIA-KV-Guideline-Kit-v4.zip`](https://github.com/marketingactsonevn-dot/KV-Guideline-Hub/releases/download/v4-20261202/BBIA-KV-Guideline-Kit-v4.zip)

## Key Features
- **actsone.production v1.0 Federated Shell**: unified `56px` topbar (`~/ | kv | bcpp | studio | sop`), `28px` hardware status rail, `268px` sidebar with **59 verified transparent mini-nukki product thumbnails** (`public/icons/{hince,bbia}/`), and cross-app `localStorage` sync (`actsone_studio_theme`, `actsone_studio_lang`).
- **Zero-JS Static SSR (112 pages)** with embedded JSON-LD & `<script id="unit-data-json">` per dossier.
- **Trilingual UI & Dossiers (`VI / EN / 한국어`)** with canonical `VI` AI endpoints and Hangul-aware search (`find.ts == find.py`, 46/46 parity).
- **8 px Design Grids**, **Universal 1-Size TikTok & Instagram Cover (`1080×1920`)** with 4 official IG archetypes per brand + live SVG Safe-Zone overlay, and **Visual-First SNS Giveaway Templates** (`3:4` & `9:16`).
- **Creative Studio Console**: Daylight Paper ↔ Midnight Darkroom (`T`), Slide-up Studio Console Drawer (`` ` ``), Command Palette (`⌘K`).

## Local Development
```bash
npm install
npm run sync         # Sync brand kits into public/brands/
npm run check        # Astro + TypeScript check
npm run build        # Build static site for root /
npm run build:pages  # Build static site for /KV-Guideline-Hub/
npm run verify       # Run 112-route Headless Chrome & parity suite
```
