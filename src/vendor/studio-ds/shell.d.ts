// Types for the actsone.production v1.0 shell runtime (shell.js).
export const STUDIO_THEME_KEY: 'actsone_studio_theme';
export const STUDIO_LANG_KEY: 'actsone_studio_lang';
export const STUDIO_URLS_KEY: 'actsone_studio_hub_urls';

export type StudioTheme = 'light' | 'dark';
export type StudioLang = 'vi' | 'en' | 'ko';

export interface StudioAppEntry {
  id: string;
  label: string;
  name: string;
  skin: string;
  url: string;
  status?: string;
  planned?: boolean;
}

export const DEFAULT_APPS: StudioAppEntry[];
export const STUDIO_APPS_KEY: 'actsone_studio_apps';
export const STUDIO_REGISTRY_PATH: '/studio-registry.json';
export function loadStudioApps(): Promise<StudioAppEntry[] | null>;
export function onStudioApps(callback: (apps: StudioAppEntry[]) => void): () => void;

export function getStudioApps(options?: {
  activeId?: string;
  homeUrl?: string;
  hubUrl?: string;
  urlOverrides?: Record<string, string> | null;
}): StudioAppEntry[];

export function getStudioTheme(): StudioTheme;
export function setStudioTheme(theme: StudioTheme): StudioTheme;
export function toggleStudioTheme(): StudioTheme;
export function getStudioLang(): StudioLang;
export function setStudioLang(lang: StudioLang | string): StudioLang;
export function setStudioSkin(skin: string): void;
export function subscribeStudioSync(callbacks?: {
  onTheme?: (theme: StudioTheme) => void;
  onLang?: (lang: StudioLang) => void;
}): () => void;
export function initStudioShell(options?: { skin?: string; bindShortcuts?: boolean }): void;

declare global {
  interface Window {
    __STUDIO_HUB_CONFIG__?: {
      urls?: Record<string, string>;
      apps?: Record<string, string>;
    };
  }
}
