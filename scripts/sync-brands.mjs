#!/usr/bin/env node
/**
 * Sync verified KV Guideline v4 kits + trilingual _i18n packs into public/brands/<slug>/
 * and generate root Multi-Brand AI entrypoints (public/brands.json & public/llms.txt).
 *
 * One-way snapshot sync: NEVER writes back to the source production workspace.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const BRANDS_OUT = path.join(PUBLIC_DIR, 'brands');

const BCPP_TASK = process.env.BCPP_KV_EXEC ||
  '/Users/nguyenle/Documents/BCPP/01_TASKS/planning/2026-11-25_Design guideline hince BBIA/Execution';
const KIT4 = path.join(BCPP_TASK, 'kit4');
const I18N_PACKS = path.join(BCPP_TASK, 'i18n', 'packs');

const GH_OWNER = process.env.KV_GH_OWNER || 'marketingactsonevn-dot';
const HUB_REPO = process.env.KV_HUB_REPO || 'KV-Guideline-Hub';
const RELEASE_TAG = process.env.KV_RELEASE_TAG || 'v4-20261202';
const SITE_ORIGIN = (process.env.KV_SITE_URL || `https://${GH_OWNER}.github.io`).replace(/\/$/, '');
const BASE_PATH = (process.env.KV_BASE_PATH || '/').replace(/\/?$/, '/');
const HUB_BASE = `${SITE_ORIGIN}${BASE_PATH}`;

const MACHINE_PATH_RULES = [
  [/\/Volumes\/Soi\.8607\/Actsone\//g, 'SYNDICATION_ARCHIVE/'],
  [/\/Users\/nguyenle\/Documents\/BCPP\//g, 'BCPP_WORKSPACE/'],
  [/\/Users\/nguyenle\//g, 'LOCAL_HOME/'],
];

function sanitizePublicDir(dir) {
  let cleaned = 0;
  const walk = (d) => {
    for (const ent of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, ent.name);
      if (ent.isDirectory()) { walk(p); continue; }
      if (!/\.(json|md|txt|html)$/i.test(ent.name)) continue;
      const orig = fs.readFileSync(p, 'utf8');
      let next = orig;
      for (const [re, rep] of MACHINE_PATH_RULES) next = next.replace(re, rep);
      if (next !== orig) {
        fs.writeFileSync(p, next, 'utf8');
        cleaned++;
      }
    }
  };
  walk(dir);
  return cleaned;
}

const BRAND_DEFS = [
  {
    slug: 'hince',
    name: 'hince',
    kitDir: 'HINCE_KV_GUIDELINE_v4',
    i18nDir: 'hince',
    zipName: 'hince-KV-Guideline-Kit-v4.zip',
    tagline: 'Narrative Beauty · Mood · Tone · Attitude',
    accent: '#A36D6A',
    uiFonts: [
      'constan.ttf', 'constani.ttf', 'constanb.ttf', 'constanz.ttf',
      'NotoSans-Regular.ttf', 'NotoSans-Medium.ttf', 'NotoSans-SemiBold.ttf',
      'BeVietnamPro-Regular.ttf', 'BeVietnamPro-SemiBold.ttf',
    ],
  },
  {
    slug: 'bbia',
    name: 'BBIA',
    kitDir: 'BBIA_KV_GUIDELINE_v4',
    i18nDir: 'BBIA',
    zipName: 'BBIA-KV-Guideline-Kit-v4.zip',
    tagline: 'BE BRAVE AS I AM · Official KV System',
    accent: '#E44B55',
    uiFonts: [
      'SVN-Univers Extended Black.ttf', 'SVN-Univers Extended Bold.ttf', 'SVN-Univers Extended Regular.ttf',
      'SVN-Univers Regular.ttf', 'SVN-Univers Bold.ttf',
      'BeVietnamPro-Regular.ttf', 'BeVietnamPro-SemiBold.ttf', 'BeVietnamPro-Bold.ttf', 'BeVietnamPro-ExtraBold.ttf',
      'FC-DK-Cool-Crayon.otf',
    ],
  },
];

function cpDir(src, dst) {
  if (!fs.existsSync(src)) return;
  fs.cpSync(src, dst, {
    recursive: true,
    force: true,
    filter: (p) => path.basename(p) !== '.DS_Store',
  });
}

function buildBrandLlmsFull(b, brandBaseUrl, releaseUrl, outDir, idx) {
  const bd = JSON.parse(fs.readFileSync(path.join(outDir, 'brand', 'data.json'), 'utf8'));
  const fmt = JSON.parse(fs.readFileSync(path.join(outDir, '_shared', 'FORMATS.json'), 'utf8'));
  const L = [
    `# ${b.name} KV & Design Guideline v4 — Full AI Context Pack`,
    `Live Brand Portal: ${HUB_BASE}${b.slug}/`,
    `Isolated Brand Data Root: ${brandBaseUrl}`,
    `AI Agent Manifest: ${brandBaseUrl}agents.json`,
    `Full Offline Kit ZIP: ${releaseUrl}`,
    '',
    '## Brand Master Rules',
    `- Story: ${bd.story || ''}`,
    `- Brand Palette: ${(bd.palette || []).slice(0, 8).map(c => `${c.hex} (${c.role || ''})`).join(', ')}`,
    `- Design Grids (8px baseline): ${Object.entries(fmt.design_grids || {}).map(([k, v]) => `${k}=${v.canvas[0]}x${v.canvas[1]} (${v.columns}c)`).join(' | ')}`,
    fmt.universal_short_cover ? `- Universal TikTok+IG Cover (1 size 1080x1920): ${fmt.universal_short_cover.rule}` : '',
    fmt.giveaway_formats ? `- Giveaway Formats: Feed 3:4 (1080x1440) + Story 9:16 (1080x1920) — templates in brand/templates/giveaway_*.html` : '',
    `- Graphic DNA: ${bd.graphic_system?.dna || ''}`,
    `- Top Brand Do: ${(bd.do || []).slice(0, 4).join(' ; ')}`,
    `- Top Brand Dont: ${(bd.dont || []).slice(0, 4).join(' ; ')}`,
    '',
    '## All Units Reference',
  ];
  for (const u of idx.units) {
    const d = JSON.parse(fs.readFileSync(path.join(outDir, u.data), 'utf8'));
    const baseU = u.data.replace(/\/[^/]+$/, '');
    const pal = (d.palette || []).slice(0, 6).map(c => c.hex).filter(Boolean).join(', ');
    const shs = (u.shades || []).slice(0, 12).map(s => `${s[0]} ${s[1]}`.trim()).join(', ');
    const fmts = Array.from(new Set((d.layouts || []).map(ly => ly.format).filter(Boolean)));
    const lets = (d.lettering || []).slice(0, 3)
      .filter(x => x.svg || x.asset)
      .map(x => `${x.text || x.id} (${brandBaseUrl}${baseU}/${x.svg || x.asset})`)
      .join(', ');
    const tpls = (u.templates || []).slice(0, 3).map(p => `${brandBaseUrl}${p}`).join(', ');
    L.push(
      `### [${u.kind}] ${u.name} (\`${u.id}\`)`,
      `- Page: ${HUB_BASE}${b.slug}/${u.id}/ | MD: ${brandBaseUrl}${u.md} | JSON: ${brandBaseUrl}${u.data} | BOARD: ${brandBaseUrl}${u.board}`,
      `- Use when: ${u.use_when || ''}`,
      `- Palette: ${pal}${fmts.length ? ` | Formats: ${fmts.join(', ')}` : ''}`,
      shs ? `- Shades: ${shs}` : '',
      lets ? `- Lettering: ${lets}` : '',
      `- Graphic DNA: ${d.graphic_system?.dna || ''}`,
      tpls ? `- Templates: ${tpls}` : '',
      `- Key Dont: ${(d.dont || []).slice(0, 3).join(' ; ')}`,
      '',
    );
  }
  return L.filter(x => x !== '').join('\n') + '\n';
}

function syncBrand(b) {
  const kitSrc = path.join(KIT4, b.kitDir);
  if (!fs.existsSync(kitSrc)) throw new Error(`Missing kit directory: ${kitSrc}`);
  const outDir = path.join(BRANDS_OUT, b.slug);
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  for (const sub of ['brand', 'lines', 'collections', '_shared']) {
    cpDir(path.join(kitSrc, sub), path.join(outDir, sub));
  }
  for (const fn of ['index.json', 'INDEX.md', 'START_HERE.md', 'FORMATS.md']) {
    fs.copyFileSync(path.join(kitSrc, fn), path.join(outDir, fn));
  }

  // Copy ALL verified Vietnamese fonts from kit4/<brand>/fonts/ for 1-click download & rendering
  const fontsOut = path.join(outDir, 'fonts');
  fs.mkdirSync(fontsOut, { recursive: true });
  cpDir(path.join(kitSrc, 'fonts'), fontsOut);

  // Copy isolated trilingual _i18n pack and neutralize any internal label for public Hub
  cpDir(path.join(I18N_PACKS, b.i18nDir), path.join(outDir, '_i18n'));
  const uiJsonPath = path.join(outDir, '_i18n', 'ui.json');
  if (fs.existsSync(uiJsonPath)) {
    const uiObj = JSON.parse(fs.readFileSync(uiJsonPath, 'utf8'));
    if (uiObj.ui?.orig_kit) {
      uiObj.ui.orig_kit = { vi: 'Kit UI SVG', en: 'Kit UI SVG', ko: '키트 UI SVG' };
    }
    fs.writeFileSync(uiJsonPath, JSON.stringify(uiObj, null, 2) + '\n', 'utf8');
  }

  const idx = JSON.parse(fs.readFileSync(path.join(outDir, 'index.json'), 'utf8'));
  const nLines = idx.units.filter(u => u.kind === 'line').length;
  const nCols = idx.units.filter(u => u.kind === 'collection').length;
  const brandDataUrl = `${HUB_BASE}brands/${b.slug}/`;
  const brandPageUrl = `${HUB_BASE}${b.slug}/`;
  const releaseUrl = `https://github.com/${GH_OWNER}/${HUB_REPO}/releases/download/${RELEASE_TAG}/${b.zipName}`;

  // Enrich isolated brand agents.json
  const ag = JSON.parse(fs.readFileSync(path.join(kitSrc, 'agents.json'), 'utf8'));
  ag.hub_root = HUB_BASE;
  ag.live_site = brandPageUrl;
  ag.data_root = brandDataUrl;
  ag.release_zip_url = releaseUrl;
  ag.search_url_template = `${brandPageUrl}?q={query}`;
  ag.languages = ['vi', 'en', 'ko'];
  ag.default_language = 'vi';
  ag.canonical_ai_language = 'vi';
  ag.lang_url_template = `${brandPageUrl}?lang={vi|en|ko}`;
  ag.entrypoints = {
    ...(ag.entrypoints || {}),
    brand_portal: brandPageUrl,
    llms_txt: `${brandDataUrl}llms.txt`,
    llms_full_txt: `${brandDataUrl}llms-full.txt`,
    agents_json: `${brandDataUrl}agents.json`,
    index_json: `${brandDataUrl}index.json`,
    formats_json: `${brandDataUrl}_shared/FORMATS.json`,
    start_here_md: `${brandDataUrl}START_HERE.md`,
    i18n_ui: `${brandDataUrl}_i18n/ui.json`,
    i18n_unit_template: `${brandDataUrl}_i18n/{lang}/{unit_id}.json`,
    browser_api: 'window.KVAgentAPI',
  };
  fs.writeFileSync(path.join(outDir, 'agents.json'), JSON.stringify(ag, null, 1) + '\n', 'utf8');

  // Generate isolated brand llms.txt & llms-full.txt
  const llms = [
    `# ${b.name} KV & Design Guideline v4`,
    '',
    `> Official interactive brand handbook & AI-agent design kit for **${b.name}** (${nLines} product lines, ${nCols} collections/editions).`,
    `> Live Brand Portal (Static HTML per dossier): ${brandPageUrl}`,
    `> Direct Search URL: ${brandPageUrl}?q={query} (emits JSON to \`<script id="kv-search-result">\`)`,
    `> Languages: VI (canonical for AI), EN & KO isolated in \`${brandDataUrl}_i18n/{en,ko}/{unit_id}.json\` (\`?lang=en|ko\`)`,
    `> Full Offline AI Kit (ZIP): ${releaseUrl}`,
    '',
    '## AI Agent Quick-Start Protocol',
    `1. Resolve target unit via \`${brandDataUrl}agents.json\` (\`shade_lookup\` / \`alias_lookup\`), \`${brandDataUrl}index.json\`, or \`${brandPageUrl}?q=<brief>\`.`,
    `2. Read inheritance chain in order: \`${brandDataUrl}brand/BRAND.md\` -> \`lines/<id>/LINE.md\` -> \`collections/<id>/COLLECTION.md\` (plus \`data.json\` & \`BOARD.webp\`).`,
    `3. Follow 8px Design Grids, universal 1-size TikTok/IG 9:16 cover safe zone, and Giveaway 3:4 & 9:16 templates in \`${brandDataUrl}_shared/FORMATS.json\`.`,
    '4. Use real `.svg` / `.webp` assets & verified `.html` templates under each unit folder; never retype custom lettering.',
    '',
    '## Core Entrypoints',
    `- [agents.json](${brandDataUrl}agents.json): Machine manifest with \`shade_lookup\` & \`alias_lookup\`.`,
    `- [llms-full.txt](${brandDataUrl}llms-full.txt): Single-fetch compact summary of Brand Master + all ${nLines + nCols} units.`,
    `- [START_HERE.md](${brandDataUrl}START_HERE.md): Mandatory 6-step workflow & owner-approved v4 rules.`,
    `- [FORMATS.md](${brandDataUrl}FORMATS.md) · [FORMATS.json](${brandDataUrl}_shared/FORMATS.json): 8px design grids, TikTok+IG 1-size cover & Giveaway rules.`,
    `- [Brand Master](${brandPageUrl}) · [BRAND.md](${brandDataUrl}brand/BRAND.md) · [JSON](${brandDataUrl}brand/data.json)`,
    '',
    '## Product Lines',
  ];
  for (const u of idx.units) {
    if (u.kind === 'line') {
      const sh = (u.shades || []).slice(0, 8).map(s => `${s[0]} ${s[1]}`.trim()).join(', ');
      llms.push(`- [${u.name}](${brandPageUrl}${u.id}/) (\`${u.id}\`) · [MD](${brandDataUrl}${u.md}) · [JSON](${brandDataUrl}${u.data}) — ${u.use_when || ''}${sh ? ` | Shades: ${sh}` : ''}`);
    }
  }
  llms.push('', '## Collections & Editions');
  for (const u of idx.units) {
    if (u.kind === 'collection') {
      const sh = (u.shades || []).slice(0, 8).map(s => `${s[0]} ${s[1]}`.trim()).join(', ');
      llms.push(`- [${u.name}](${brandPageUrl}${u.id}/) (\`${u.id}\`) · [MD](${brandDataUrl}${u.md}) · [JSON](${brandDataUrl}${u.data}) — ${u.use_when || ''}${sh ? ` | Shades: ${sh}` : ''}`);
    }
  }
  fs.writeFileSync(path.join(outDir, 'llms.txt'), llms.join('\n') + '\n', 'utf8');
  fs.writeFileSync(path.join(outDir, 'llms-full.txt'), buildBrandLlmsFull(b, brandDataUrl, releaseUrl, outDir, idx), 'utf8');

  const sanitizedFiles = sanitizePublicDir(outDir);

  let totalBytes = 0, fileCount = 0;
  const walk = dir => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(p);
      else { fileCount++; totalBytes += fs.statSync(p).size; }
    }
  };
  walk(outDir);
  console.log(`[SYNC ${b.slug}] ${nLines} lines + ${nCols} collections | ${fileCount} files | ${(totalBytes / 1e6).toFixed(1)} MB | sanitized=${sanitizedFiles} -> public/brands/${b.slug}`);

  return {
    slug: b.slug,
    name: b.name,
    tagline: b.tagline,
    accent: b.accent,
    lines_count: nLines,
    collections_count: nCols,
    total_units: 1 + nLines + nCols,
    portal_url: brandPageUrl,
    data_root: brandDataUrl,
    llms_txt: `${brandDataUrl}llms.txt`,
    llms_full_txt: `${brandDataUrl}llms-full.txt`,
    agents_json: `${brandDataUrl}agents.json`,
    index_json: `${brandDataUrl}index.json`,
    release_zip_url: releaseUrl,
  };
}

// shortcut: the BCPP kit4 source folder is gone since 11/12/2026. The committed public/ snapshot (already at the
// Pages base, plus hand-added font fields this script does not write) is then the source: keep it untouched.
// Restore a kit source (e.g. the v4 release ZIPs) before changing kit content.
const missingKits = BRAND_DEFS.filter(b => !fs.existsSync(path.join(KIT4, b.kitDir)));
if (missingKits.length) {
  const snapshotOk = fs.existsSync(path.join(PUBLIC_DIR, 'brands.json')) &&
    missingKits.every(b => fs.existsSync(path.join(BRANDS_OUT, b.slug, 'agents.json')));
  if (!snapshotOk) throw new Error(`Missing kit directory and no public snapshot: ${KIT4}`);
  console.warn(`[SYNC] kit source missing (${missingKits.map(b => b.slug).join(', ')}): keeping the committed public/ snapshot unchanged.`);
  process.exit(0);
}

fs.mkdirSync(BRANDS_OUT, { recursive: true });
const brandSummaries = BRAND_DEFS.map(syncBrand);

// Root Hub AI Registry (brands.json + llms.txt)
const hubRegistry = {
  schema: 'kv-guideline-hub-v1',
  name: 'KV.ARCHIVE — Unified Multi-Brand KV & Design Guideline Hub',
  version: 'v5-astro',
  hub_url: HUB_BASE,
  languages: ['vi', 'en', 'ko'],
  canonical_ai_language: 'vi',
  isolation_rule: 'Each brand has an isolated data namespace under /brands/<slug>/ and its own offline Kit ZIP. Always load only the target brand to avoid cross-brand contamination.',
  brands: brandSummaries,
};
fs.writeFileSync(path.join(PUBLIC_DIR, 'brands.json'), JSON.stringify(hubRegistry, null, 2) + '\n', 'utf8');

const rootLlms = [
  '# KV.ARCHIVE — Multi-Brand KV & Design Guideline Hub',
  '',
  '> Unified brand visual & design guideline console built for human designers and AI agents. Each brand maintains strict context isolation under `/brands/<slug>/` and its own offline Kit ZIP.',
  `> Hub URL: ${HUB_BASE}`,
  `> Machine Brand Registry: ${HUB_BASE}brands.json`,
  '',
  '## How AI Agents Should Use This Hub',
  '1. Identify the target brand from the user request (e.g., `hince` or `BBIA`).',
  '2. Load ONLY that brand\'s isolated `llms.txt` or `agents.json` — never mix rules, hex palettes, fonts, or campaign assets across brands.',
  '3. Every dossier page (`/<brand>/<unit_id>/`) is pre-rendered static HTML with embedded JSON-LD and `<script type="application/json" id="unit-data-json">`.',
  '',
  '## Available Brands',
  ...brandSummaries.map(b =>
    `- **${b.name}** (${b.lines_count} lines, ${b.collections_count} collections) — [Brand Portal](${b.portal_url}) · [llms.txt](${b.llms_txt}) · [llms-full.txt](${b.llms_full_txt}) · [agents.json](${b.agents_json}) · [Offline Kit ZIP](${b.release_zip_url})`
  ),
  '',
];
fs.writeFileSync(path.join(PUBLIC_DIR, 'llms.txt'), rootLlms.join('\n'), 'utf8');
fs.writeFileSync(path.join(PUBLIC_DIR, '.nojekyll'), '', 'utf8');
console.log(`[SYNC HUB] Wrote public/brands.json, public/llms.txt, public/.nojekyll (${brandSummaries.length} brands).`);
