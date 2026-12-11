# actsone.production v1.0 — Design System Contract (Human & AI Agents)

## 1. Core Principle: Unified Terminal Shell × Independent Brand Skins
All connected apps (**Production Hub**, **KV Archive**, **Actsone Production Handbook**, **BCPP Brand Image Studio**, **Team SOP**, **3D.LIBRARY**, and future tools) share ONE structural Terminal-Studio grammar while preserving each brand or program's distinct identity:

- **NEVER hardcode a brand color in core components.** Use semantic `--ds-*` tokens exclusively.
- **Apply identity via `data-skin` on `<html>`:**
  - `data-skin="neutral"` → Production Hub, Team SOP, 3D.LIBRARY, neutral tools (Graphite Ink `#181817` + Steel Teal `#0F6B6B` / Darkroom `#54C7C0`).
  - `data-skin="bcpp"` → Actsone Production Handbook & BCPP Brand Image Studio (Sky Blue `#63C7FA`, Ocean `#135D83`, Powder `#B5D9F2`, Sun `#F9EC00`, Deep Navy Ink `#182B3A`, `Newsreader Variable` display).
  - `data-skin="hince"` → KV Archive · hince (Dusty Rose `#A36D6A`, Warm Gray `#CFC7C0`, Constantia display, 2 px radius).
  - `data-skin="bbia"` → KV Archive · BBIA (Brave Red `#E44B55`, Salmon `#EAA09C`, Jet `#231815`, 0 px sharp Swiss radius, uppercase extended display).

## 2. Hard Structural Rules (Non-Negotiable)
1. **8 px baseline & 4 px micro-grid**: Every padding, gap, height, and margin uses `--ds-sp-*` tokens.
2. **No literal colors or fonts past `tokens.css` / `skins.css`**.
3. **Typography discipline**:
   - `--ds-font-display`: page titles (`h1`, `h2`) only.
   - `--ds-font-body` (`Be Vietnam Pro`): all prose, descriptions, labels, table headers, forms.
   - `--ds-font-mono` (`JetBrains Mono`): strictly for terminal chrome, paths (`~/app/route`), command bars, hex/token values, spec rails, keyboard hints (`⌘K`, `T`), and code blocks. Never set long paragraphs in mono.
4. **No Box-Soup / No Nested Cards**: Never place a bordered `.ds-card` inside another `.ds-card`. Prefer hairline `.ds-metrics-inline` over rows of 5+ bordered pill boxes.
5. **Dual Lighting**: Every view MUST pass WCAG AA contrast in both Daylight (`data-theme="light"`) and Midnight Darkroom (`data-theme="dark"`).
6. **Zero-JS & Motion Floor**: Core text, headings, tables, and navigation must render statically without JS; never use `transition: all`; honor `prefers-reduced-motion: reduce`; keep `overflow-x: clip` on `html` & `body`.

## 3. Shared Shell Integration (React 19 / Astro 7 / Svelte 5 / HTML)
```js
import '@actsone/studio-ds';
import { initStudioShell } from '@actsone/studio-ds/shell.js';

initStudioShell({ skin: 'bcpp' }); // syncs Daylight/Midnight across all apps via localStorage
```
Drop `<studio-app-switcher active="bcpp-studio"></studio-app-switcher>` in the left slot of `.ds-topbar` to get the synchronized cross-app switcher across every repo.

**Live app list (since 11/12/2026):** the switcher reads the Hub's `/studio-registry.json` (= `apps.registry.json`) from the current origin, caches it in `localStorage` `actsone_studio_apps` and re-renders (`studio:apps` event; `onStudioApps(cb)` for framework bars). Links from that origin or github.io become root paths, so the switcher stays on GitHub Pages or on the team server. Adding an app = edit `apps.registry.json` + the Hub's `public/studio-registry.json` and deploy the Hub; the other apps pick it up without a rebuild. `DEFAULT_APPS` is only the offline/first-visit fallback. Actsone Production Handbook (single HTML, no DS import) carries an ES5 copy of this logic in its template.

**Phone bar (≤1080 / ≤720 / ≤480), same in every app, modelled on Actsone Production Handbook:** `.ds-menu-btn` ☰ first → app switcher → brand mark (`.ds-hide-xs`) → `>_` → app links (`.ds-hide-sm`) → theme → language (`VI ▾`, globe `.ds-hide-xs`). The switcher never leaves the bar and is never copied into a drawer or a page strip. ☰ always opens the app's left drawer (`.ds-sidebar.is-open` + `.ds-sb-backdrop.is-open`, under the 56px bar); controls that no longer fit in the bar (brand pickers, mode routes) move into the top of that drawer.

**Status bar (28px), same in every app:** `.ds-sb-l` = `.ds-sb-mode` chip → `.ds-sb-path` → context (`.ds-hide-sm`) → `actsone.production v1.0` (`.ds-sb-dim .ds-hide-md`); `.ds-sb-m` = key hints or secondary status (`.ds-hide-lg`); `.ds-sb-r` = key-only buttons (`.ds-hide-lg`) → `T · Daylight` / `T · Midnight` → language code (`.ds-hide-sm`, cycles languages). Always one line: the left group shrinks with an ellipsis (path last), hints and buttons never shrink. Hide steps match the top bar: `.ds-hide-lg` ≤1260, `.ds-hide-md` ≤1080, `.ds-hide-sm` ≤720, `.ds-hide-xs` ≤480.
