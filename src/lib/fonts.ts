import type { BrandFontsManifest, FontCatalogEntry, TypographyItem } from './types';

export function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const EXTERNAL_FONT_PATTERNS: [RegExp, string, string][] = [
  [/noto\s*sans\s*(cjk\s*)?kr/i, 'https://fonts.google.com/specimen/Noto+Sans+KR', 'Google Fonts · Noto Sans KR'],
  [/be\s*vietnam\s*pro/i, 'https://fonts.google.com/specimen/Be+Vietnam+Pro', 'Google Fonts'],
  [/roboto\s*condensed/i, 'https://fonts.google.com/specimen/Roboto+Condensed', 'Google Fonts'],
  [/\broboto\b/i, 'https://fonts.google.com/specimen/Roboto', 'Google Fonts'],
  [/noto\s*sans/i, 'https://fonts.google.com/specimen/Noto+Sans', 'Google Fonts'],
  [/montserrat/i, 'https://fonts.google.com/specimen/Montserrat', 'Google Fonts'],
  [/comfortaa/i, 'https://fonts.google.com/specimen/Comfortaa', 'Google Fonts'],
  [/nunito/i, 'https://fonts.google.com/specimen/Nunito', 'Google Fonts'],
  [/\binter\b/i, 'https://fonts.google.com/specimen/Inter', 'Google Fonts'],
];

export function resolveExternalFontLink(fontKit?: string, fontOriginal?: string): { url: string; label: string } | null {
  const hay = `${fontKit || ''} ${fontOriginal || ''}`;
  for (const [re, url, label] of EXTERNAL_FONT_PATTERNS) {
    if (re.test(hay)) return { url, label };
  }
  return null;
}

export function splitFontKitFiles(fontKitFile?: string | null): string[] {
  if (!fontKitFile) return [];
  return String(fontKitFile)
    .split(/[;,]/)
    .map(s => s.trim().replace(/^\/+/, ''))
    .filter(Boolean);
}

export function findCatalogFonts(fontKitFile?: string | null, catalog?: BrandFontsManifest | null): FontCatalogEntry[] {
  if (!fontKitFile || !catalog?.fonts?.length) return [];
  const out: FontCatalogEntry[] = [];
  const seen = new Set<string>();
  for (const clean of splitFontKitFiles(fontKitFile)) {
    const base = clean.split('/').pop() || clean;
    const found = catalog.fonts.find(f => f.path === clean || f.file === base);
    if (found && !seen.has(found.file)) {
      seen.add(found.file);
      out.push(found);
    }
  }
  return out;
}

export function getUnitKitFonts(typos: TypographyItem[], catalog?: BrandFontsManifest | null): FontCatalogEntry[] {
  if (!catalog?.fonts?.length || !typos.length) return [];
  const seen = new Set<string>();
  const out: FontCatalogEntry[] = [];
  for (const t of typos) {
    for (const found of findCatalogFonts(t.font_kit_file, catalog)) {
      if (!seen.has(found.file)) {
        seen.add(found.file);
        out.push(found);
      }
    }
  }
  return out;
}
