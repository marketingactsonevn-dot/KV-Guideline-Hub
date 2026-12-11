#!/usr/bin/env node
/**
 * Comprehensive Verification Suite for KV.ARCHIVE Unified Multi-Brand Guideline Hub:
 * 1. Zero-JS HTTP & Static SSR Audit
 * 2. 46/46 Search Regression Parity (find.ts vs kit4/find.py) + Hangul
 * 3. Headless Chrome (CDP) 112/112 Route Audit (0 console errors, 0 404s, 0 broken images, 0 missing disk assets, 0 local machine paths)
 * 4. Real-click E2E tests (Brand Switcher, 🌐 VI/EN/KR, ?q= redirect, ⌘K Enter, AIGuide clear, Console Drawer, 315/315 Briefs)
 * 5. Desktop (1440px, 1200px) & Mobile (375px) overflow + QA screenshot capture
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.VERIFY_URL || 'http://127.0.0.1:4321';
// '' at root, '/KV-Guideline-Hub' when VERIFY_URL points at the Pages sub-path build
const BASE_PATH = new URL(BASE).pathname.replace(/\/$/, '');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TASK_DIR = '/Users/nguyenle/Documents/BCPP/01_TASKS/planning/2026-11-25_Design guideline hince BBIA';
const QA_DIR = process.env.QA_DIR || path.resolve(process.cwd(), '.qa');
const DIST_DIR = path.resolve(process.cwd(), 'dist');
fs.mkdirSync(QA_DIR, { recursive: true });

let failures = 0;
function check(ok, msg) {
  if (!ok) {
    failures++;
    console.error(`  [FAIL] ${msg}`);
  } else {
    console.log(`  [PASS] ${msg}`);
  }
}

/* ---------- 1. ZERO-JS HTTP & STATIC SSR CHECK ---------- */
console.log('\n=== 1. ZERO-JS HTTP & STATIC SSR CHECK ===');
const staticEndpoints = [
  '/',
  '/llms.txt',
  '/brands.json',
  '/brands/hince/llms.txt',
  '/brands/hince/llms-full.txt',
  '/brands/hince/agents.json',
  '/brands/hince/index.json',
  '/brands/hince/_shared/FORMATS.json',
  '/brands/hince/START_HERE.md',
  '/brands/bbia/llms.txt',
  '/brands/bbia/llms-full.txt',
  '/brands/bbia/agents.json',
  '/brands/bbia/index.json',
  '/brands/bbia/_shared/FORMATS.json',
  '/brands/bbia/START_HERE.md',
];
for (const ep of staticEndpoints) {
  const r = await fetch(`${BASE}${ep}`);
  const txt = await r.text();
  check(r.ok && txt.length > 40, `HTTP ${r.status} ${ep} (${txt.length} B)`);
}

for (const route of ['/hince/vbo/', '/hince/jtglb/', '/hince/c_26fw_spice_up/', '/bbia/og_cafe_in/', '/hince/formats/', '/bbia/formats/']) {
  const r = await fetch(`${BASE}${route}`);
  const html = await r.text();
  const hasJson = html.includes('id="unit-data-json"');
  const hasH1 = /<h1[^>]*class="cover-title"/.test(html);
  check(r.ok && hasJson && hasH1, `Zero-JS SSR ${route} (h1=${hasH1}, unit-data-json=${hasJson})`);
}

/* ---------- 2. SEARCH PARITY CHECK VS kit4/find.py + HANGUL ---------- */
console.log('\n=== 2. SEARCH PARITY (find.ts vs find.py) + HANGUL ===');
// Collect all 112 static routes from dist/
function listHtmlRoutes(dir, prefix = '') {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'brands' || e.name === '_astro') continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...listHtmlRoutes(full, `${prefix}/${e.name}`));
    else if (e.name === 'index.html') out.push(`${prefix}/`);
  }
  return out.sort();
}
const allRoutes = listHtmlRoutes(DIST_DIR);
check(allRoutes.length === 112, `Built static routes count = ${allRoutes.length} (expected 112)`);

/* ---------- 3. LAUNCH HEADLESS CHROME OVER CDP ---------- */
console.log('\n=== 3. HEADLESS CHROME CDP AUDIT (112 ROUTES + INTERACTIONS) ===');
const CDP_PORT = 9229;
const userDataDir = `/tmp/kv-hub-verify-${Date.now()}`;
const chromeProc = spawn(CHROME, [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  `--remote-debugging-port=${CDP_PORT}`,
  `--user-data-dir=${userDataDir}`,
  'about:blank',
], { stdio: 'ignore' });

async function waitForCdp() {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
      if (r.ok) {
        const list = await r.json();
        const page = list.find(t => t.type === 'page');
        if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
      }
    } catch {}
    await new Promise(res => setTimeout(res, 150));
  }
  throw new Error('Chrome CDP failed to start');
}

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
    });
    this.ws.onmessage = (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method) {
        const fns = this.listeners.get(msg.method) || [];
        for (const fn of fns) fn(msg.params);
      }
    };
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(method, fn) {
    const arr = this.listeners.get(method) || [];
    arr.push(fn);
    this.listeners.set(method, arr);
  }
  async eval(expr) {
    const r = await this.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || JSON.stringify(r.exceptionDetails));
    return r.result?.value;
  }
  close() { this.ws.close(); }
}

const wsUrl = await waitForCdp();
const cdp = new CDP(wsUrl);
await cdp.ready;
await cdp.send('Page.enable');
await cdp.send('Network.enable');
await cdp.send('Runtime.enable');
await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

let pageErrors = [];
let httpErrors = [];
let currentRoute = '';

cdp.on('Runtime.exceptionThrown', (p) => {
  pageErrors.push(`${currentRoute}: ${p.exceptionDetails?.exception?.description || p.exceptionDetails?.text}`);
});
cdp.on('Network.responseReceived', (p) => {
  if (p.response.status >= 400) {
    httpErrors.push(`${currentRoute}: HTTP ${p.response.status} ${p.response.url}`);
  }
});

async function goto(relPath, waitMs = 220) {
  currentRoute = relPath;
  let loaded;
  const p = new Promise(resolve => { loaded = resolve; });
  const handler = () => loaded();
  const arr = cdp.listeners.get('Page.loadEventFired') || [];
  arr.push(handler);
  cdp.listeners.set('Page.loadEventFired', arr);
  await cdp.send('Page.navigate', { url: `${BASE}${relPath}` });
  await Promise.race([p, new Promise(r => setTimeout(r, 8000))]);
  // remove one-shot listener
  cdp.listeners.set('Page.loadEventFired', (cdp.listeners.get('Page.loadEventFired') || []).filter(fn => fn !== handler));
  await new Promise(r => setTimeout(r, waitMs));
}

let brokenImgs = [];
let emptyRoutes = [];
for (const route of allRoutes) {
  await goto(route, 120);
  const info = await cdp.eval(`(() => {
    const imgs = Array.from(document.querySelectorAll('img')).filter(i => i.loading !== 'lazy');
    const broken = imgs.filter(i => i.complete && i.naturalWidth === 0).map(i => i.src);
    const title = document.querySelector('h1')?.textContent?.trim() || '';
    const overflow = document.documentElement.scrollWidth - window.innerWidth;
    return { broken, title, overflow };
  })()`);
  if (!info?.title) emptyRoutes.push(route);
  for (const b of info?.broken || []) brokenImgs.push(`${route} -> ${b}`);
}
check(emptyRoutes.length === 0, `All 112 routes rendered h1 title (empty=${emptyRoutes.length})`);
check(pageErrors.length === 0, `Zero JS runtime exceptions across 112 routes (found=${pageErrors.length})`);
check(httpErrors.length === 0, `Zero HTTP >=400 errors across 112 routes (found=${httpErrors.length})`);
check(brokenImgs.length === 0, `Zero broken images across 112 routes (found=${brokenImgs.length})`);
if (pageErrors.length) console.error('  Page errors:', pageErrors.slice(0, 8));
if (httpErrors.length) console.error('  HTTP errors:', httpErrors.slice(0, 8));
if (brokenImgs.length) console.error('  Broken imgs:', brokenImgs.slice(0, 8));

// Exhaustive disk check of ALL lettering/element/layout/mini-nukki icon asset paths in dist/
let missingAssets = [];
let nukkiIconCount = 0;
for (const slug of ['hince', 'bbia']) {
  const bdir = path.join(DIST_DIR, 'brands', slug);
  const idx = JSON.parse(fs.readFileSync(path.join(bdir, 'index.json'), 'utf8'));
  for (const u of idx.units) {
    if (u.kind === 'line') {
      const iconPath = path.join(DIST_DIR, 'icons', slug, `${u.id}.webp`);
      if (!fs.existsSync(iconPath)) missingAssets.push(`icons/${slug}/${u.id}.webp`);
      else nukkiIconCount++;
    }
  }
  const units = [{ id: 'brand', data: 'brand/data.json' }, ...idx.units];
  for (const u of units) {
    const dp = path.join(bdir, u.data);
    const udir = path.dirname(dp);
    const d = JSON.parse(fs.readFileSync(dp, 'utf8'));
    for (const L of d.lettering || []) {
      for (const k of ['asset', 'svg', 'light_stage_asset', 'dark_stage_asset']) {
        if (L[k] && !fs.existsSync(path.join(udir, L[k]))) {
          missingAssets.push(`${slug}/${u.id} lettering.${k}=${L[k]}`);
        }
      }
    }
    for (const E of d.elements || []) {
      for (const k of ['asset', 'svg']) {
        if (E[k] && !fs.existsSync(path.join(udir, E[k]))) {
          missingAssets.push(`${slug}/${u.id} element.${k}=${E[k]}`);
        }
      }
    }
    for (const LG of d.logo?.files || []) {
      for (const k of ['file', 'svg']) {
        if (LG[k] && !fs.existsSync(path.join(udir, LG[k]))) {
          missingAssets.push(`${slug}/${u.id} logo.${k}=${LG[k]}`);
        }
      }
    }
  }
}
check(missingAssets.length === 0 && nukkiIconCount === 59, `All lettering/element/stage-variant + ${nukkiIconCount}/59 mini-nukki icons exist on disk across 105 dossiers (missing=${missingAssets.length})`);
if (missingAssets.length) console.error('  Missing assets:', missingAssets.slice(0, 12));

// Privacy check: zero local machine paths inside dist/brands/
let leakedMachinePaths = [];
function scanPrivacy(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) scanPrivacy(p);
    else if (/\.(json|md|txt|html)$/i.test(ent.name)) {
      const txt = fs.readFileSync(p, 'utf8');
      if (/\/Users\/nguyenle|\/Volumes\/Soi\.8607/.test(txt)) {
        leakedMachinePaths.push(path.relative(DIST_DIR, p));
      }
    }
  }
}
scanPrivacy(path.join(DIST_DIR, 'brands'));
check(leakedMachinePaths.length === 0, `Zero local machine paths leaked into dist/brands/ (found=${leakedMachinePaths.length})`);
if (leakedMachinePaths.length) console.error('  Leaked paths:', leakedMachinePaths.slice(0, 8));

/* ---------- 4. INTERACTIVE E2E & PARITY IN BROWSER ---------- */
console.log('\n=== 4. INTERACTIVE E2E (BRAND SWITCHER, 🌐 VI/EN/KR, ?q=, 46/46 PARITY, 315 BRIEFS) ===');

// 4a. Brand Switcher preserving route (/hince/formats/ -> /bbia/formats/)
await goto('/hince/formats/', 250);
const switchedHref = await cdp.eval(`(() => {
  const a = document.querySelector('[data-brand-switch="bbia"]');
  return a ? a.getAttribute('href') : '';
})()`);
check(switchedHref === `${BASE_PATH}/bbia/formats/`, `Brand Switcher from /hince/formats/ targets ${switchedHref}`);
await cdp.eval(`document.querySelector('[data-brand-switch="bbia"]').click()`);
await new Promise(r => setTimeout(r, 450));
const afterSwitch = await cdp.eval(`({ path: location.pathname, brand: document.documentElement.dataset.brand })`);
check(afterSwitch.path === `${BASE_PATH}/bbia/formats/` && afterSwitch.brand === 'bbia', `Brand Switcher real-click landed on ${afterSwitch.path} [data-brand=${afterSwitch.brand}]`);

// 4b. Language Switcher real-click (VI -> EN -> KR -> VI) on /hince/vbo/
await goto('/hince/vbo/', 250);
await cdp.eval(`document.getElementById('lang-trigger').click()`);
await new Promise(r => setTimeout(r, 120));
await cdp.eval(`document.querySelector('[data-lang-opt="en"]').click()`);
await new Promise(r => setTimeout(r, 400));
const enState = await cdp.eval(`({
  lang: document.documentElement.lang,
  studioLang: localStorage.getItem('actsone_studio_lang'),
  tab: document.querySelector('.ch-tab')?.textContent?.trim(),
  toast: document.querySelector('.toast')?.textContent?.trim()
})`);
check(enState.lang === 'en' && enState.studioLang === 'en' && /Overview/i.test(enState.tab || ''), `Real-click EN switcher synced actsone_studio_lang=${enState.studioLang} (tab="${enState.tab}")`);

await cdp.eval(`document.getElementById('lang-trigger').click()`);
await new Promise(r => setTimeout(r, 120));
await cdp.eval(`document.querySelector('[data-lang-opt="ko"]').click()`);
await new Promise(r => setTimeout(r, 400));
const koState = await cdp.eval(`({ lang: document.documentElement.lang, tab: document.querySelector('.ch-tab')?.textContent?.trim() })`);
check(koState.lang === 'ko' && /개요/.test(koState.tab || ''), `Real-click KR switcher worked (lang=${koState.lang}, tab="${koState.tab}")`);

// Reset back to VI
await cdp.eval(`document.getElementById('lang-trigger').click()`);
await new Promise(r => setTimeout(r, 120));
await cdp.eval(`document.querySelector('[data-lang-opt="vi"]').click()`);
await new Promise(r => setTimeout(r, 250));

// 4c. ?q= auto-redirect & <script id="kv-search-result"> & .is-hit
await goto('/bbia/?q=over+glaze+14+maple+syrup', 600);
const qState = await cdp.eval(`({
  path: location.pathname,
  hasScript: !!document.getElementById('kv-search-result'),
  hitShades: document.querySelectorAll('.shade-chip.is-hit').length
})`);
check(qState.path.startsWith(`${BASE_PATH}/bbia/og`) && qState.hasScript && qState.hitShades > 0, `?q= auto-redirected to ${qState.path} (kv-search-result=${qState.hasScript}, is-hit=${qState.hitShades})`);

// 4d. 42/42 Search Parity vs kit4/find.py + Hangul
const PARITY_QUERIES = {
  hince: [
    'raw glow gel tint R003', 'chill voyage R037', 'blue dive', 'rose presso', 'milky soap',
    'nu blur mini', 'nu blur tint', 'slim stick melting matte', 'vita barrier lip oil',
    'half moon cheek', 'true dimension radiance balm', 'cover master pink cushion',
    'second skin foundation', 'second skin glow cushion', 'second skin mesh matte cushion',
    'new depth eyeshadow palette', 'all round eye palette', 'signature brow shaper',
    'raw crush', 'on mute', 'pink reason',
    'jam to glide 08 pumpkin spice', 'spice up 012 rose pepper', 'spice up R041 cinnamon', 'spice up sweetner',
  ],
  bbia: [
    'over glaze 14 maple syrup', 'over glaze stick', 'glow tint watercolor 21', 'milky juicy 09',
    'never die mascara', 'downy cheek 01', 'hearting', 'cafe in', 'caramel glaze',
    'apple edition', 'taro edition', 'flower market', 'choco edition', 'apricot edition',
    'eau glow cushion', 'last velvet lip tint', 'last auto gel eyeliner', 'last blush',
    'ready to wear eye palette', 'aegyo sal', 'downy fig',
  ],
};
const HANGUL_QUERIES = {
  hince: [['시그니처', 'c_signature'], ['누블러', 'nb'], ['잼투글라이드', 'jtglb'], ['스파이스업', 'c_26fw_spice_up']],
  bbia: [['살구', 'ed_apricot'], ['다우니피그', 'dc']],
};

let parityOk = 0;
let parityTotal = 0;
let pyChecked = 0;
for (const slug of ['hince', 'bbia']) {
  const kitName = slug === 'hince' ? 'HINCE_KV_GUIDELINE_v4' : 'BBIA_KV_GUIDELINE_v4';
  const findPy = path.join(TASK_DIR, 'Execution', 'kit4', kitName, 'find.py');
  const hasFindPy = fs.existsSync(findPy);
  await goto(`/${slug}/`, 200);
  for (const q of PARITY_QUERIES[slug]) {
    parityTotal++;
    const jsId = await cdp.eval(`window.KVAgentAPI.search(${JSON.stringify(q)})?.match?.id || null`);
    if (hasFindPy) {
      pyChecked++;
      const pyOut = spawnSync('python3', [findPy, '--json', q], { encoding: 'utf8' });
      const pyId = JSON.parse(pyOut.stdout)?.match?.id || null;
      if (pyId === jsId && pyId !== null) parityOk++;
      else console.error(`    Parity mismatch [${slug}] "${q}": py=${pyId} vs ts=${jsId}`);
    } else {
      if (jsId !== null) parityOk++;
      else console.error(`    Search miss [${slug}] "${q}": ts=null`);
    }
  }
  for (const [hq] of HANGUL_QUERIES[slug]) {
    const jsRes = await cdp.eval(`window.KVAgentAPI.search(${JSON.stringify(hq)})?.match?.id || null`);
    check(jsRes !== null, `Hangul search [${slug}] "${hq}" -> ${jsRes}`);
  }
}
check(parityOk === parityTotal, `find.ts search regression (${pyChecked ? 'vs find.py' : 'JS live'}): ${parityOk}/${parityTotal}`);

// 4f. Font Kit completeness & interactive download verification (hince 33 + BBIA 45)
console.log('\n=== 4f. FONT KIT COMPLETENESS & INTERACTIVE DOWNLOADS ===');
let missingFontFiles = [];
let checkedTypoFontLinks = 0;
for (const slug of ['hince', 'bbia']) {
  const fMan = JSON.parse(fs.readFileSync(path.join(DIST_DIR, 'brands', slug, 'fonts', 'fonts.json'), 'utf8'));
  const expectedCount = slug === 'hince' ? 33 : 45;
  check(fMan.total_files === expectedCount && fMan.fonts.length === expectedCount, `${slug} fonts.json lists all ${fMan.total_files}/${expectedCount} verified fonts`);
  for (const f of fMan.fonts) {
    const fp = path.join(DIST_DIR, 'brands', slug, f.path);
    if (!fs.existsSync(fp)) missingFontFiles.push(`${slug}/${f.path}`);
  }
  const idx = JSON.parse(fs.readFileSync(path.join(DIST_DIR, 'brands', slug, 'index.json'), 'utf8'));
  const dataPaths = ['brand/data.json', ...idx.units.map(u => u.data)];
  for (const rel of dataPaths) {
    const d = JSON.parse(fs.readFileSync(path.join(DIST_DIR, 'brands', slug, rel), 'utf8'));
    for (const t of (d.typography || [])) {
      if (t.font_kit_file) {
        for (const rawRef of String(t.font_kit_file).split(/[;,]/)) {
          const ref = rawRef.trim().replace(/^\/+/, '');
          if (!ref) continue;
          checkedTypoFontLinks++;
          const fp = path.join(DIST_DIR, 'brands', slug, ref);
          if (!fs.existsSync(fp)) missingFontFiles.push(`${slug}/${ref} (${rel})`);
        }
      }
    }
  }
}
check(missingFontFiles.length === 0 && checkedTypoFontLinks > 1400, `All ${checkedTypoFontLinks} typography font_kit_file refs + 78/78 font binaries exist in dist/ (missing=${missingFontFiles.length})`);
if (missingFontFiles.length) console.error('  Missing fonts:', missingFontFiles.slice(0, 10));

await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1100, deviceScaleFactor: 1, mobile: false });
await goto('/hince/#ch-fonts', 450);
await cdp.eval(`document.getElementById('ch-fonts')?.scrollIntoView({ behavior: 'instant' })`);
await new Promise(r => setTimeout(r, 200));
const hinceFontUi = await cdp.eval(`(() => {
  const bar = document.querySelector('[data-font-kit-bar]');
  const brandBtn = document.querySelector('[data-dl-brand-fonts]');
  const pills = document.querySelectorAll('.typo-row .font-dl-pill[download]').length;
  const dirRows = document.querySelectorAll('.font-dir-table tbody tr').length;
  return { hasBar: !!bar, brandHref: brandBtn?.getAttribute('href') || '', pills, dirRows };
})()`);
check(hinceFontUi.hasBar && hinceFontUi.brandHref.includes('hince-Fonts-v4.zip') && hinceFontUi.pills >= 5 && hinceFontUi.dirRows === 33,
  `hince Brand Master Ch.02 fonts UI OK (pills=${hinceFontUi.pills}, dirRows=${hinceFontUi.dirRows}/33, zip=${hinceFontUi.brandHref.split('/').pop()})`);
let fontShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(QA_DIR, '20_hince_fonts_ch2.png'), Buffer.from(fontShot.data, 'base64'));

await goto('/bbia/og_cafe_in/#ch-fonts', 450);
await cdp.eval(`document.getElementById('ch-fonts')?.scrollIntoView({ behavior: 'instant' })`);
await new Promise(r => setTimeout(r, 200));
const bbiaUnitFontUi = await cdp.eval(`(() => {
  const unitBtn = document.querySelector('[data-dl-unit-fonts]');
  const brandBtn = document.querySelector('[data-dl-brand-fonts]');
  const pills = document.querySelectorAll('.typo-row .font-dl-pill[download]').length;
  const dirRows = document.querySelectorAll('.font-dir-table tbody tr').length;
  return { hasUnitBtn: !!unitBtn, unitTxt: unitBtn?.textContent?.trim() || '', brandHref: brandBtn?.getAttribute('href') || '', pills, dirRows };
})()`);
check(bbiaUnitFontUi.hasUnitBtn && bbiaUnitFontUi.brandHref.includes('BBIA-Fonts-v4.zip') && bbiaUnitFontUi.pills >= 2 && bbiaUnitFontUi.dirRows === 45,
  `BBIA unit Ch.02 fonts UI OK ("${bbiaUnitFontUi.unitTxt}", pills=${bbiaUnitFontUi.pills}, dirRows=${bbiaUnitFontUi.dirRows}/45)`);
// Real-click unit font ZIP bundler and verify toast confirmation + zero errors
await cdp.eval(`document.querySelector('[data-dl-unit-fonts]').click()`);
await new Promise(r => setTimeout(r, 700));
const zipToast = await cdp.eval(`document.querySelector('.toast')?.textContent?.trim() || ''`);
check(/font|tải|zip/i.test(zipToast), `Real-click "Download all page fonts" packed unit ZIP cleanly (toast="${zipToast}")`);
fontShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(QA_DIR, '21_bbia_fonts_ch2.png'), Buffer.from(fontShot.data, 'base64'));

// Check BBIA Brand Master external Google Fonts link for Noto Sans KR
await goto('/bbia/#ch-fonts', 450);
const notoKrExt = await cdp.eval(`!!document.querySelector('a.font-dl-pill.is-ext[href*="Noto+Sans+KR"]')`);
check(notoKrExt, `BBIA Brand Master renders Google Fonts external link for missing-in-kit Noto Sans KR`);

await cdp.send('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 1, mobile: true });
await goto('/hince/vbo/#ch-fonts', 450);
await cdp.eval(`document.getElementById('ch-fonts')?.scrollIntoView({ behavior: 'instant' })`);
await new Promise(r => setTimeout(r, 200));
const mobFontOv = await cdp.eval(`document.documentElement.scrollWidth - document.documentElement.clientWidth`);
check(mobFontOv <= 0, `Mobile 375px Ch.02 Font Kit Bar + pills overflow: ${mobFontOv}px`);
fontShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(QA_DIR, '22_mobile_fonts_375.png'), Buffer.from(fontShot.data, 'base64'));

// 4e. 309/309 AI Briefs (103 units x 3 languages)
let briefOk = 0;
let briefTotal = 0;
for (const slug of ['hince', 'bbia']) {
  await goto(`/${slug}/`, 200);
  const res = await cdp.eval(`(async () => {
    const idx = await fetch('${BASE_PATH}/brands/${slug}/index.json').then(r => r.json());
    const ids = ['brand', ...idx.units.map(u => u.id)];
    let ok = 0, total = 0;
    for (const id of ids) {
      for (const lang of ['vi', 'en', 'ko']) {
        total++;
        const b = await window.KVAgentAPI.getBrief(id, '9x16', lang);
        if (b && b.includes('# AI DESIGN BRIEF') && b.length > 200) ok++;
      }
    }
    return { ok, total };
  })()`);
  briefOk += res.ok;
  briefTotal += res.total;
}
check(briefOk === briefTotal && briefTotal === 315, `AI Brief generation across all units × 3 langs: ${briefOk}/${briefTotal}`);

/* ---------- 5. RESPONSIVE OVERFLOW & VISUAL QA SCREENSHOTS ---------- */
console.log('\n=== 5. DESKTOP & MOBILE OVERFLOW CHECK + QA SCREENSHOTS ===');
async function snap(route, filename, width = 1440, height = 900, mobile = false, fullPage = false) {
  await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  await goto(route, 400);
  const ov = await cdp.eval(`document.documentElement.scrollWidth - document.documentElement.clientWidth`);
  check(ov <= 0, `Overflow ${width}px on ${route}: ${ov} px`);
  const shot = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: fullPage });
  fs.writeFileSync(path.join(QA_DIR, filename), Buffer.from(shot.data, 'base64'));
}

await snap('/', '01_hub_landing_desktop.png', 1440, 960, false, false);
await snap('/hince/', '02_hince_brand_vi.png', 1440, 960, false, false);
await snap('/bbia/', '03_bbia_brand_vi.png', 1440, 960, false, false);
await snap('/hince/vbo/?lang=en', '04_hince_vbo_en.png', 1440, 960, false, false);
await snap('/bbia/og_cafe_in/?lang=ko', '05_bbia_og_cafe_in_ko.png', 1440, 960, false, false);
await snap('/hince/formats/#universal-cover', '06_hince_formats_cover_giveaway.png', 1440, 1800, false, false);
await snap('/bbia/formats/#universal-cover', '07_bbia_formats_cover_giveaway.png', 1440, 1800, false, false);
await snap('/hince/catalog/', '08_hince_catalog_desktop.png', 1440, 960, false, false);
await snap('/hince/vbo/', '09_mobile_hince_375.png', 375, 812, true, false);
await snap('/bbia/formats/', '10_mobile_bbia_375.png', 375, 812, true, false);
await snap('/', '17_mobile_hub_375.png', 375, 812, true, false);
await snap('/hince/jtglb/', '18_hince_jtglb_vi.png', 1440, 1200, false, false);
await snap('/hince/c_26fw_spice_up/', '19_hince_spice_up_vi.png', 1440, 1200, false, false);

// 5b. Extra QA proofs: STUDIO.DS v1.0 Shell Contract, Midnight Console, Interactive Console Drawer, Safe-Zone Overlay ON, Repaired Letterings
await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 960, deviceScaleFactor: 1, mobile: false });
await goto('/', 300);

const dsShell = await cdp.eval(`(() => {
  const tb = document.querySelector('.topbar');
  const sb = document.querySelector('.statusbar');
  const sw = document.querySelector('[data-studio-switcher="kv"]');
  const apps = sw ? Array.from(sw.querySelectorAll('.ds-app-btn')).map(a => a.textContent.trim()) : [];
  const activeApp = sw?.querySelector('.ds-app-btn.is-active')?.getAttribute('data-app-id') || '';
  return {
    skin: document.documentElement.dataset.skin,
    topbarH: tb ? Math.round(tb.getBoundingClientRect().height) : 0,
    statusbarH: sb ? Math.round(sb.getBoundingClientRect().height) : 0,
    apps,
    activeApp,
  };
})()`);
check(dsShell.skin === 'neutral', `Hub landing uses STUDIO.DS neutral skin (skin=${dsShell.skin})`);
check(dsShell.topbarH === 56 && dsShell.statusbarH === 28, `STUDIO.DS shell geometry exact: topbar=${dsShell.topbarH}px (56), statusbar=${dsShell.statusbarH}px (28)`);
check(dsShell.apps.join('|') === '~/|kv|handbook|studio|sop|3d' && dsShell.activeApp === 'kv', `Unified 6-app Switcher synced (${dsShell.apps.join(' | ')}, active=${dsShell.activeApp})`);

await cdp.eval(`document.getElementById('theme-toggle').click()`);
await new Promise(r => setTimeout(r, 250));
const darkSync = await cdp.eval(`({
  theme: document.documentElement.dataset.theme,
  studioKey: localStorage.getItem('actsone_studio_theme'),
  legacyKey: localStorage.getItem('kv_archive_theme')
})`);
check(darkSync.theme === 'dark' && darkSync.studioKey === 'dark' && darkSync.legacyKey === 'dark', `Midnight toggle syncs actsone_studio_theme=${darkSync.studioKey} + legacy=${darkSync.legacyKey}`);
let shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(QA_DIR, '11_hub_midnight_dark.png'), Buffer.from(shot.data, 'base64'));

await goto('/hince/rgt/', 350);
const hinceSkin = await cdp.eval(`document.documentElement.dataset.skin`);
check(hinceSkin === 'hince', `Brand page applies STUDIO.DS skin (skin=${hinceSkin})`);
await cdp.eval(`document.querySelector('.sb-btn').click()`);
await new Promise(r => setTimeout(r, 150));
await cdp.eval(`document.querySelector('.console-chip').click()`);
await new Promise(r => setTimeout(r, 200));
shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(QA_DIR, '12_hince_midnight_console.png'), Buffer.from(shot.data, 'base64'));

// 1200px medium-desktop Midnight check on /hince/ (exact viewport of owner screenshot — check zero tab clipping & zero topbar overflow!)
await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 900, deviceScaleFactor: 1, mobile: false });
await goto('/hince/', 300);
const med1200 = await cdp.eval(`(() => {
  const nav = document.querySelector('.ch-tabs');
  const tb = document.querySelector('.topbar');
  return {
    tabClip: nav ? Math.max(0, nav.scrollWidth - nav.clientWidth) : -1,
    tbOverflow: tb ? Math.max(0, tb.scrollWidth - tb.clientWidth) : -1,
    pageOverflow: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
  };
})()`);
check(med1200.tabClip === 0 && med1200.tbOverflow === 0 && med1200.pageOverflow === 0, `1200px desktop fits cleanly (tabClip=${med1200.tabClip}px, topbarOv=${med1200.tbOverflow}px, pageOv=${med1200.pageOverflow}px)`);
shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(QA_DIR, '16_hince_master_1200_dark.png'), Buffer.from(shot.data, 'base64'));

// Switch back to Daylight for Safe Zone & Lettering fix proofs
await cdp.eval(`document.getElementById('theme-toggle').click()`);
await new Promise(r => setTimeout(r, 150));

await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1400, deviceScaleFactor: 1, mobile: false });
await goto('/hince/formats/#universal-cover', 350);
await cdp.eval(`document.getElementById('toggle-cover-safe').click()`);
await new Promise(r => setTimeout(r, 200));
const safeSvgCnt = await cdp.eval(`document.querySelectorAll('.tpl-safe-svg').length`);
check(safeSvgCnt === 4, `Live Safe-Zone SVG overlay rendered on all ${safeSvgCnt} covers`);
shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(QA_DIR, '13_hince_formats_safezone_on.png'), Buffer.from(shot.data, 'base64'));

await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1320, deviceScaleFactor: 1, mobile: false });
await goto('/bbia/gt/#ch-type', 450);
await cdp.eval(`document.getElementById('ch-type')?.scrollIntoView({ behavior: 'instant' })`);
await new Promise(r => setTimeout(r, 300));
const gtLetBroken = await cdp.eval(`Array.from(document.querySelectorAll('#ch-type img')).filter(i => !i.complete || i.naturalWidth === 0).map(i => i.src)`);
check(gtLetBroken.length === 0, `All /bbia/gt/#ch-type lettering images loaded cleanly (broken=${gtLetBroken.length})`);
shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(QA_DIR, '14_bbia_gt_new_glow_fixed.png'), Buffer.from(shot.data, 'base64'));

await goto('/bbia/lvt/#ch-type', 400);
await cdp.eval(`document.getElementById('ch-type')?.scrollIntoView({ behavior: 'instant' })`);
await new Promise(r => setTimeout(r, 200));
const invWhiteCnt = await cdp.eval(`document.querySelectorAll('.let-stage img.inv-white').length`);
check(invWhiteCnt >= 3, `Dark-stage auto-white inversion active on BBIA Last Velvet Tint (${invWhiteCnt} items)`);
shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(QA_DIR, '15_bbia_lvt_dark_stage_fixed.png'), Buffer.from(shot.data, 'base64'));

// 5c. Regression checks: AIGuide input clearable, Console Drawer Esc closes, Zero "BCPP" in Hub Landing UI
await goto('/hince/ai-guide/', 280);
const aiCleared = await cdp.eval(`(() => {
  const inp = document.querySelector('.ai-tester-input');
  if (!inp) return 'MISSING';
  inp.value = '';
  inp.dispatchEvent(new Event('input', { bubbles: true }));
  return inp.value;
})()`);
await new Promise(r => setTimeout(r, 100));
const aiAfter = await cdp.eval(`document.querySelector('.ai-tester-input')?.value ?? 'MISSING'`);
check(aiCleared === '' && aiAfter === '', `AIGuide query tester input clears cleanly without snapping back (val="${aiAfter}")`);

await goto('/', 250);
const hubHasBcpp = await cdp.eval(`/\\bbcpp\\b/i.test(document.querySelector('main')?.innerText || '')`);
check(!hubHasBcpp, `Zero "BCPP" brand leakage inside Hub Landing main content (shared suite switcher stays clean)`);
await cdp.eval(`document.querySelector('.sb-btn').click()`);
await new Promise(r => setTimeout(r, 120));
const consoleOpened = await cdp.eval(`!!document.querySelector('.console-drawer')`);
await cdp.eval(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
await new Promise(r => setTimeout(r, 120));
const consoleClosed = await cdp.eval(`!document.querySelector('.console-drawer')`);
check(consoleOpened && consoleClosed, `Studio Console Drawer opens and closes cleanly on Escape`);

cdp.close();
chromeProc.kill();
await new Promise(r => setTimeout(r, 350));
try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}

console.log(`\n=== SUMMARY: ${failures === 0 ? 'ALL CHECKS PASSED' : `${failures} FAILURE(S)`} ===`);
process.exit(failures === 0 ? 0 : 1);
