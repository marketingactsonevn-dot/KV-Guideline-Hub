import type { BrandSlug, LangCode, UIDict } from './types';
import {
  getStudioLang,
  getStudioTheme,
  setStudioLang,
  setStudioTheme,
  subscribeStudioSync,
  type StudioTheme,
} from '../vendor/studio-ds/shell.js';

const VALID_LANGS: LangCode[] = ['vi', 'en', 'ko'];
export type { StudioTheme };
export const LANG_SHORT: Record<LangCode, string> = { vi: 'VI', en: 'EN', ko: 'KR' };
export const LANG_TOAST: Record<LangCode, string> = {
  vi: 'Ngôn ngữ: Tiếng Việt',
  en: 'Language: English',
  ko: '언어: 한국어',
};

class StudioUIStore {
  theme = $state<StudioTheme>('light');
  consoleOpen = $state(false);
  private syncBound = false;

  initTheme() {
    if (typeof window === 'undefined') {
      this.theme = 'light';
      return;
    }
    const resolved = getStudioTheme();
    this.theme = resolved;
    document.documentElement.dataset.theme = resolved;
    if (!this.syncBound) {
      this.syncBound = true;
      subscribeStudioSync({
        onTheme: (next) => {
          this.theme = next;
        },
        onLang: (next) => {
          if (VALID_LANGS.includes(next as LangCode) && next !== i18n.lang) {
            void i18n.setLang(next as LangCode, false);
          }
        },
      });
    }
  }

  toggleTheme() {
    this.setTheme(this.theme === 'dark' ? 'light' : 'dark');
  }

  setTheme(next: StudioTheme) {
    this.theme = next;
    if (typeof window !== 'undefined') {
      setStudioTheme(next);
    }
  }

  toggleConsole() {
    this.consoleOpen = !this.consoleOpen;
  }
}

export const studio = new StudioUIStore();

const unitCache: Record<string, Record<string, string>> = {};
const formatsCache: Record<string, Record<LangCode, Record<string, string>>> = {};
const indexI18nCache: Record<string, Record<LangCode, Record<string, string>>> = {};

class I18nStore {
  lang = $state<LangCode>('vi');
  unitStrings = $state<Record<string, string>>({});
  formatsStrings = $state<Record<string, string>>({});
  indexUseWhen = $state<Record<string, string>>({});
  uiDict = $state<UIDict | null>(null);
  toastMsg = $state<string>('');
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private brand: BrandSlug = 'hince';
  private unitId: string | null = null;
  private basePath = '/';

  init(opts: { brand: BrandSlug; unitId?: string | null; basePath: string; uiDict: UIDict }) {
    this.brand = opts.brand;
    this.unitId = opts.unitId ?? null;
    this.basePath = opts.basePath.replace(/\/?$/, '/');
    this.uiDict = opts.uiDict;

    if (typeof window === 'undefined') {
      this.lang = 'vi';
      this.unitStrings = {};
      this.formatsStrings = {};
      this.indexUseWhen = {};
      return;
    }

    const params = new URLSearchParams(location.search);
    const u = (params.get('lang') || '').toLowerCase() as LangCode;
    const stored = getStudioLang() as LangCode;
    const resolved: LangCode = VALID_LANGS.includes(u) ? u : (VALID_LANGS.includes(stored) ? stored : 'vi');
    this.lang = resolved;
    document.documentElement.lang = resolved;
    if (resolved !== 'vi') {
      void this.loadPacks(resolved);
    }
  }

  showToast(msg: string) {
    this.toastMsg = msg;
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { this.toastMsg = ''; }, 2100);
  }

  copy(txt: string, label?: string) {
    const msg = label || `${this.t('toast_copied')}: ${txt.slice(0, 48)}`;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(txt).then(() => this.showToast(msg)).catch(() => this.showToast(msg));
    } else if (typeof document !== 'undefined') {
      const ta = document.createElement('textarea');
      ta.value = txt;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const legacyExec = Reflect.get(document, 'execCommand') as ((cmd: string) => boolean) | undefined;
      legacyExec?.call(document, 'copy');
      ta.remove();
      this.showToast(msg);
    }
  }

  async loadUnitDict(brand: BrandSlug, lang: LangCode, unitId: string): Promise<Record<string, string>> {
    if (lang === 'vi' || !unitId) return {};
    const key = `${brand}:${lang}:${unitId}`;
    if (unitCache[key]) return unitCache[key];
    try {
      const r = await fetch(`${this.basePath}brands/${brand}/_i18n/${lang}/${unitId}.json`);
      if (!r.ok) return {};
      const j = await r.json();
      unitCache[key] = j?.strings || {};
      return unitCache[key];
    } catch {
      return {};
    }
  }

  private async loadPacks(targetLang: LangCode) {
    if (targetLang === 'vi') {
      this.unitStrings = {};
      this.formatsStrings = {};
      this.indexUseWhen = {};
      return;
    }
    const jobs: Promise<void>[] = [];
    if (this.unitId) {
      jobs.push(this.loadUnitDict(this.brand, targetLang, this.unitId).then(m => { this.unitStrings = m; }));
    }
    if (!formatsCache[this.brand]) {
      jobs.push(
        fetch(`${this.basePath}brands/${this.brand}/_i18n/formats.json`)
          .then(r => (r.ok ? r.json() : null))
          .then(d => { if (d) { formatsCache[this.brand] = d; this.formatsStrings = d[targetLang] || {}; } })
          .catch(() => {})
      );
    } else {
      this.formatsStrings = formatsCache[this.brand][targetLang] || {};
    }
    if (!indexI18nCache[this.brand]) {
      jobs.push(
        fetch(`${this.basePath}brands/${this.brand}/_i18n/index_i18n.json`)
          .then(r => (r.ok ? r.json() : null))
          .then(d => { if (d) { indexI18nCache[this.brand] = d; this.indexUseWhen = d[targetLang] || {}; } })
          .catch(() => {})
      );
    } else {
      this.indexUseWhen = indexI18nCache[this.brand][targetLang] || {};
    }
    await Promise.all(jobs);
  }

  async setLang(newLang: LangCode, notify = true) {
    const clean: LangCode = VALID_LANGS.includes(newLang) ? newLang : 'vi';
    this.lang = clean;
    if (typeof window !== 'undefined') {
      setStudioLang(clean);
      const params = new URLSearchParams(location.search);
      if (clean === 'vi') params.delete('lang'); else params.set('lang', clean);
      const qs = params.toString();
      history.replaceState(null, '', `${location.pathname}${qs ? '?' + qs : ''}${location.hash}`);
    }
    await this.loadPacks(clean);
    if (notify) this.showToast(LANG_TOAST[clean]);
  }

  cycleLang() {
    const idx = VALID_LANGS.indexOf(this.lang);
    const next = VALID_LANGS[(idx + 1) % VALID_LANGS.length];
    return this.setLang(next, true);
  }

  t(key: string, vars?: Record<string, string | number>): string {
    const entry = this.uiDict?.ui?.[key];
    const raw = entry ? (entry[this.lang] ?? entry.vi ?? key) : key;
    let out = Array.isArray(raw) ? raw.join(' · ') : String(raw);
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        out = out.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v ?? ''));
      }
    }
    return out;
  }

  tList(key: string): string[] {
    const entry = this.uiDict?.ui?.[key];
    const raw = entry ? (entry[this.lang] ?? entry.vi) : [];
    return Array.isArray(raw) ? raw : [];
  }

  tx(s: unknown): string {
    if (s == null) return '';
    const str = String(s);
    if (this.lang === 'vi' || !str.trim()) return str;
    return this.unitStrings[str.trim()] || str;
  }

  txFmt(s: unknown): string {
    if (s == null) return '';
    const str = String(s);
    if (this.lang === 'vi' || !str.trim()) return str;
    return this.formatsStrings[str.trim()] || this.unitStrings[str.trim()] || str;
  }

  txUseWhen(unitId: string, fallback = ''): string {
    if (this.lang === 'vi') return fallback;
    return this.indexUseWhen[unitId] || fallback;
  }

  txImgKey(k: string): string {
    const e = this.uiDict?.imagery_keys?.[k.toLowerCase()];
    return e ? (e[this.lang] || e.vi || k) : k;
  }

  txElType(tp: string): string {
    const e = this.uiDict?.el_types?.[(tp || 'khác').toLowerCase()];
    return e ? (e[this.lang] || e.vi || tp) : tp;
  }

  txProductType(raw?: string): string {
    if (!raw) return '';
    if (this.lang === 'vi') return raw;
    const translated = this.tx(raw);
    if (translated !== raw) return translated;
    const map: Record<string, { en: string; ko: string }> = {
      'Dầu dưỡng môi (4.5ml)': { en: 'Lip Oil (4.5ml)', ko: '립 오일 (4.5ml)' },
      'Kem dưỡng đêm (50ml)': { en: 'Night Cream (50ml)', ko: '나이트 크림 (50ml)' },
      'Son kem lì (mini 1.6g)': { en: 'Matte Blur Lip Tint (Mini 1.6g)', ko: '매트 립 틴트 (미니 1.6g)' },
      'Son kem lì mini 1.6g (Nu Blur Tint Mini, 10 màu)': { en: 'Matte Blur Lip Tint Mini (1.6g, 10 shades)', ko: '누 블러 틴트 미니 (1.6g, 10컬러)' },
      'son dưỡng dạng sáp (hũ 10g)': { en: 'Lip Oil Balm (10g jar)', ko: '립 오일 밤 (10g)' },
      'son thỏi tint bóng (water tint lipstick)': { en: 'Water Tint Lipstick', ko: '워터 립스틱' },
      'tinh chất dưỡng môi (tuýp 8g)': { en: 'Lip Oil Essence (8g tube)', ko: '립 오일 에센스 (8g)' },
    };
    const hit = map[raw.trim()];
    if (hit) return hit[this.lang];
    return raw.replace(/\s*\([^)]*[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ][^)]*\)/gi, '').trim() || raw;
  }
}

export const i18n = new I18nStore();

/* Lightbox reactive state */
export interface LightboxItem { src: string; cap: string; }

class LightboxStore {
  open = $state(false);
  items = $state<LightboxItem[]>([]);
  idx = $state(0);

  show(items: LightboxItem[], startIdx = 0) {
    if (!items.length) return;
    this.items = items;
    this.idx = ((startIdx % items.length) + items.length) % items.length;
    this.open = true;
  }
  showSingle(src: string, cap = '') {
    this.show([{ src, cap }], 0);
  }
  step(delta: number) {
    if (!this.items.length) return;
    this.idx = (this.idx + delta + this.items.length) % this.items.length;
  }
  close() {
    this.open = false;
  }
}

export const lightbox = new LightboxStore();
