/**
 * actsone.production v1.0 — Framework-Agnostic Shell & Sync Runtime
 * Drop into ANY sub-app (React 19, Astro 7, Svelte 5, or static HTML):
 *   import { initStudioShell, getStudioApps, getStudioTheme, setStudioTheme, toggleStudioTheme } from '@actsone/studio-ds/shell.js';
 *
 * Synchronizes Daylight/Midnight theme and VI/EN/KR language across all apps
 * hosted on the same origin via shared localStorage keys, and exposes a unified
 * multi-app registry ready to connect into the central Production Hub launcher.
 */

export const STUDIO_THEME_KEY = 'actsone_studio_theme';
export const STUDIO_LANG_KEY = 'actsone_studio_lang';
export const STUDIO_URLS_KEY = 'actsone_studio_hub_urls';

export const DEFAULT_APPS = [
  { id: 'hub', label: '~/', name: 'Production Hub', skin: 'neutral', url: '/', status: 'live' },
  { id: 'kv', label: 'kv', name: 'KV Archive', skin: 'hince', url: 'https://marketingactsonevn-dot.github.io/KV-Guideline-Hub/', status: 'live' },
  { id: 'bcpp-handbook', label: 'handbook', name: 'Actsone Production Handbook', skin: 'bcpp', url: 'https://marketingactsonevn-dot.github.io/actsone-production-handbook/', status: 'live' },
  { id: 'bcpp-studio', label: 'studio', name: 'Brand Image Studio', skin: 'bcpp', url: 'https://marketingactsonevn-dot.github.io/bcpp-brand-day/', status: 'live' },
  { id: 'sop', label: 'sop', name: 'Team SOP', skin: 'neutral', url: 'https://marketingactsonevn-dot.github.io/sop/', status: 'live' },
  { id: '3d', label: '3d', name: '3D Library', skin: 'neutral', url: 'https://marketingactsonevn-dot.github.io/3d-library/', status: 'live' },
];

/**
 * Live app list: every app reads the Hub's registry when it opens, so a new app shows in every
 * switcher after a Hub deploy only. Cached per origin so the next page renders the full list at once.
 */
export const STUDIO_APPS_KEY = 'actsone_studio_apps';
export const STUDIO_REGISTRY_PATH = '/studio-registry.json';
const PAGES_ORIGIN = 'https://marketingactsonevn-dot.github.io';
let registryApps = null;
let registryLoad = null;

function cachedApps() {
  try {
    const list = JSON.parse(localStorage.getItem(STUDIO_APPS_KEY) || 'null');
    return Array.isArray(list) && list.length ? list : null;
  } catch {
    return null;
  }
}

function appsFromRegistry(json) {
  const apps = (Array.isArray(json?.apps) ? json.apps : [])
    .filter((a) => a && typeof a.id === 'string' && typeof a.url === 'string')
    .map((a) => {
      const known = DEFAULT_APPS.find((d) => d.id === a.id);
      let url = a.url;
      try {
        // This origin served the registry, so the whole suite lives here (GitHub Pages or the team server): stay on it.
        const u = new URL(a.url, location.href);
        if (u.origin === PAGES_ORIGIN || u.origin === location.origin) url = u.pathname + u.search + u.hash;
      } catch {}
      return { id: a.id, label: a.short || known?.label || a.id, name: known?.name || a.name || a.id, skin: known?.skin || 'neutral', url, status: 'live' };
    });
  return apps.length ? apps : null;
}

/** Fetch the Hub registry once per page; resolves to the app list, or null where there is no Hub (local dev). */
export function loadStudioApps() {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return Promise.resolve(null);
  registryLoad ??= fetch(STUDIO_REGISTRY_PATH, { cache: 'no-cache' })
    .then((r) => (r.ok && /json/.test(r.headers.get('content-type') || '') ? r.json() : null))
    .then((json) => {
      const apps = json && appsFromRegistry(json);
      if (!apps) return null;
      registryApps = apps;
      try {
        localStorage.setItem(STUDIO_APPS_KEY, JSON.stringify(apps));
      } catch {}
      window.dispatchEvent(new CustomEvent('studio:apps', { detail: { apps } }));
      return apps;
    })
    .catch(() => null);
  return registryLoad;
}

/** Call back when the live app list arrives (re-render the switcher); returns an unsubscribe function. */
export function onStudioApps(callback) {
  if (typeof window === 'undefined') return () => {};
  const handle = () => callback(getStudioApps());
  window.addEventListener('studio:apps', handle);
  loadStudioApps();
  return () => window.removeEventListener('studio:apps', handle);
}

/**
 * Resolve studio suite apps with optional runtime/build overrides so the same
 * switcher works locally, on standalone GitHub Pages, or behind a central Production Hub.
 * Base list: Hub registry (live or cached) > DEFAULT_APPS.
 * Override priority: explicit overrides > window.__STUDIO_HUB_CONFIG__.urls > localStorage actsone_studio_hub_urls > base list.
 */
export function getStudioApps(options = {}) {
  const { activeId = '', homeUrl = '', hubUrl = '', urlOverrides = null } = options || {};
  let storedMap = null;
  let globalMap = null;
  let base = DEFAULT_APPS;

  if (typeof window !== 'undefined') {
    base = registryApps || cachedApps() || DEFAULT_APPS;
    try {
      const cfg = window.__STUDIO_HUB_CONFIG__;
      if (cfg && typeof cfg === 'object') {
        globalMap = cfg.urls || cfg.apps || null;
      }
    } catch {}
    try {
      const raw = localStorage.getItem(STUDIO_URLS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') storedMap = parsed;
      }
    } catch {}
  }

  return base.map((app) => {
    let url = app.url;
    if (storedMap && typeof storedMap[app.id] === 'string' && storedMap[app.id]) url = storedMap[app.id];
    if (globalMap && typeof globalMap[app.id] === 'string' && globalMap[app.id]) url = globalMap[app.id];
    if (urlOverrides && typeof urlOverrides[app.id] === 'string' && urlOverrides[app.id]) url = urlOverrides[app.id];
    if (app.id === 'hub' && hubUrl) url = hubUrl;
    if (activeId && app.id === activeId && homeUrl) url = homeUrl;
    const planned = url.startsWith('#') || (app.id === 'sop' && url === '#sop-planned');
    return { ...app, url, planned };
  });
}

export function getStudioTheme() {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = localStorage.getItem(STUDIO_THEME_KEY) || localStorage.getItem('kv_archive_theme');
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function setStudioTheme(theme) {
  const next = theme === 'dark' ? 'dark' : 'light';
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = next;
  }
  try {
    localStorage.setItem(STUDIO_THEME_KEY, next);
    localStorage.setItem('kv_archive_theme', next);
  } catch {}
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('studio:theme', { detail: { theme: next } }));
  }
  return next;
}

export function toggleStudioTheme() {
  return setStudioTheme(getStudioTheme() === 'dark' ? 'light' : 'dark');
}

const VALID_STUDIO_LANGS = ['vi', 'en', 'ko'];

export function getStudioLang() {
  if (typeof window === 'undefined') return 'vi';
  try {
    const saved = (localStorage.getItem(STUDIO_LANG_KEY) || localStorage.getItem('kv_archive_lang') || localStorage.getItem('bcpp-lang') || '').toLowerCase();
    return VALID_STUDIO_LANGS.includes(saved) ? saved : 'vi';
  } catch {
    return 'vi';
  }
}

export function setStudioLang(lang) {
  const clean = VALID_STUDIO_LANGS.includes(String(lang || '').toLowerCase()) ? String(lang).toLowerCase() : 'vi';
  if (typeof document !== 'undefined') {
    document.documentElement.lang = clean;
  }
  try {
    localStorage.setItem(STUDIO_LANG_KEY, clean);
    localStorage.setItem('kv_archive_lang', clean);
  } catch {}
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('studio:lang', { detail: { lang: clean } }));
  }
  return clean;
}

export function setStudioSkin(skin) {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.skin = skin || 'neutral';
  }
}

export function subscribeStudioSync({ onTheme, onLang } = {}) {
  if (typeof window === 'undefined') return () => {};
  const handleStorage = (e) => {
    if ((e.key === STUDIO_THEME_KEY || e.key === 'kv_archive_theme') && onTheme) {
      const t = getStudioTheme();
      if (typeof document !== 'undefined') document.documentElement.dataset.theme = t;
      onTheme(t);
    }
    if ((e.key === STUDIO_LANG_KEY || e.key === 'kv_archive_lang') && onLang) {
      onLang(getStudioLang());
    }
  };
  const handleTheme = (e) => {
    if (onTheme) onTheme(e?.detail?.theme || getStudioTheme());
  };
  const handleLang = (e) => {
    if (onLang) onLang(e?.detail?.lang || getStudioLang());
  };
  window.addEventListener('storage', handleStorage);
  window.addEventListener('studio:theme', handleTheme);
  window.addEventListener('studio:lang', handleLang);
  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener('studio:theme', handleTheme);
    window.removeEventListener('studio:lang', handleLang);
  };
}

export function initStudioShell({ skin = 'neutral', bindShortcuts = true } = {}) {
  setStudioSkin(skin);
  setStudioTheme(getStudioTheme());
  if (bindShortcuts && typeof window !== 'undefined') {
    window.addEventListener('keydown', (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key.toLowerCase() === 't' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        toggleStudioTheme();
      }
    });
  }
}

/**
 * Custom Element <studio-app-switcher active="kv" home-url="/" hub-url="/">
 * Zero-dependency Web Component usable identically inside React, Astro, Svelte, or HTML.
 */
if (typeof window !== 'undefined' && typeof customElements !== 'undefined' && !customElements.get('studio-app-switcher')) {
  class StudioAppSwitcher extends HTMLElement {
    connectedCallback() {
      this.render();
      this.off = onStudioApps(() => this.render());
    }
    disconnectedCallback() {
      this.off?.();
    }
    static get observedAttributes() {
      return ['active', 'home-url', 'hub-url'];
    }
    attributeChangedCallback() {
      this.render();
    }
    render() {
      const activeId = this.getAttribute('active') || 'hub';
      const homeUrl = this.getAttribute('home-url') || '';
      const hubUrl = this.getAttribute('hub-url') || '';
      const apps = getStudioApps({ activeId, homeUrl, hubUrl });
      const nav = document.createElement('nav');
      nav.className = 'ds-app-switch';
      nav.setAttribute('aria-label', 'Switch studio application');
      for (const app of apps) {
        const a = document.createElement('a');
        a.className = `ds-app-btn${app.id === activeId ? ' is-active' : ''}`;
        a.href = app.url;
        a.textContent = app.label;
        a.setAttribute('aria-label', app.name);
        a.setAttribute('title', app.planned ? `${app.name} (planned)` : app.name);
        a.dataset.appId = app.id;
        if (app.planned) a.dataset.planned = 'true';
        if (app.id === activeId) a.setAttribute('aria-current', 'page');
        nav.appendChild(a);
      }
      this.replaceChildren(nav);
    }
  }
  customElements.define('studio-app-switcher', StudioAppSwitcher);
}
