# KV.ARCHIVE — Unified Multi-Brand KV & Design Guideline Console

Official unified KV & Design Guideline console for **hince** (43 dossiers) and **BBIA** (60 dossiers) — built with **Astro 7 + Svelte 5 + TypeScript** for both Art Directors and Zero-JS AI Agents.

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
- [`hince-KV-Guideline-Kit-v4.zip`](https://github.com/marketingactsonevn-dot/KV-Guideline-Hub/releases/download/v4-20261201/hince-KV-Guideline-Kit-v4.zip)
- [`BBIA-KV-Guideline-Kit-v4.zip`](https://github.com/marketingactsonevn-dot/KV-Guideline-Hub/releases/download/v4-20261201/BBIA-KV-Guideline-Kit-v4.zip)

## Key Features
- **Zero-JS Static SSR (110 pages)** with embedded JSON-LD & `<script id="unit-data-json">` per dossier.
- **Trilingual UI & Dossiers (`VI / EN / 한국어`)** with canonical `VI` AI endpoints and Hangul-aware search (`find.ts == find.py`, 42/42 parity).
- **8 px Design Grids**, **Universal 1-Size TikTok & Instagram Cover (`1080×1920`)** with 4 official IG archetypes per brand + live SVG Safe-Zone overlay, and **Visual-First SNS Giveaway Templates** (`3:4` & `9:16`).
- **Creative Studio Console**: Daylight Paper ↔ Midnight Darkroom (`T`), Slide-up Studio Console Drawer (`` ` ``), Command Palette (`⌘K`).

## Local Development
```bash
npm install
npm run sync      # Sync brand kits into public/brands/
npm run check     # Astro + TypeScript check
npm run build     # Build static site into dist/
npm run verify    # Run 110-route Headless Chrome & parity suite
```
