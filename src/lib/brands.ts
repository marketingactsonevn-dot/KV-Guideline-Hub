import type { BrandConfig, BrandSlug, IndexUnit } from './types';

const GH_OWNER = import.meta.env?.PUBLIC_KV_GH_OWNER || 'marketingactsonevn-dot';
const HUB_REPO = import.meta.env?.PUBLIC_KV_HUB_REPO || 'KV-Guideline-Hub';
const RELEASE_TAG = import.meta.env?.PUBLIC_KV_RELEASE_TAG || 'v4-20261202';
const DRIVE_ASSET_BRAND = 'https://drive.google.com/drive/folders/1rlJ6wZzeMDB_xtfU6KQYnsc8dOXSd9RH';
const BASE_PATH = (import.meta.env?.BASE_URL || '/').replace(/\/?$/, '/');

export const BRANDS: Record<BrandSlug, BrandConfig> = {
  hince: {
    slug: 'hince',
    name: 'hince',
    title: 'hince · KV & Design Guideline v4',
    subtitle: {
      vi: 'Sổ tay hình ảnh & thiết kế',
      en: 'Visual & Design Guideline',
      ko: '비주얼 & 디자인 가이드북',
    },
    tagline: 'Narrative Beauty · Mood · Tone · Attitude',
    quote: 'Build Your Own Narrative. hince',
    accent: '#A36D6A',
    logoSvg: 'brand/assets/brand__logo__logotype_color.svg',
    logoWhiteSvg: 'brand/assets/brand__logo__logotype_white.svg',
    zipName: 'hince-KV-Guideline-Kit-v4.zip',
    releaseUrl: `https://github.com/${GH_OWNER}/${HUB_REPO}/releases/download/${RELEASE_TAG}/hince-KV-Guideline-Kit-v4.zip`,
    fontsZipName: 'hince-Fonts-v4.zip',
    fontsZipBytes: 19786352,
    fontsReleaseUrl: `https://github.com/${GH_OWNER}/${HUB_REPO}/releases/download/${RELEASE_TAG}/hince-Fonts-v4.zip`,
    driveAssetBrandUrl: DRIVE_ASSET_BRAND,
    sampleQueries: ['chill voyage R037', 'raw glow gel tint R003', 'blue dive', 'nu blur mini', 'rose presso', 'half moon cheek'],
    faviconSvg: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%23935E59'/%3E%3Ctext x='16' y='23' text-anchor='middle' font-family='Georgia,serif' font-size='21' fill='%23FFFFFF'%3Eh%3C/text%3E%3C/svg%3E",
  },
  bbia: {
    slug: 'bbia',
    name: 'BBIA',
    title: 'BBIA · KV & Design Guideline v4',
    subtitle: {
      vi: 'Brand Identity & KV Guidebook',
      en: 'Brand Identity & KV Guidebook',
      ko: '브랜드 아이덴티티 & KV 가이드북',
    },
    tagline: 'BE BRAVE AS I AM',
    quote: 'BE BRAVE AS I AM · Official KV System',
    accent: '#E44B55',
    logoSvg: 'brand/assets/bbia__logo__black.svg',
    logoWhiteSvg: 'brand/assets/bbia__logo__white.svg',
    zipName: 'BBIA-KV-Guideline-Kit-v4.zip',
    releaseUrl: `https://github.com/${GH_OWNER}/${HUB_REPO}/releases/download/${RELEASE_TAG}/BBIA-KV-Guideline-Kit-v4.zip`,
    fontsZipName: 'BBIA-Fonts-v4.zip',
    fontsZipBytes: 9946002,
    fontsReleaseUrl: `https://github.com/${GH_OWNER}/${HUB_REPO}/releases/download/${RELEASE_TAG}/BBIA-Fonts-v4.zip`,
    driveAssetBrandUrl: DRIVE_ASSET_BRAND,
    sampleQueries: ['over glaze 14 maple syrup', 'glow tint watercolor 21', 'milky juicy 09', 'never die mascara', 'downy cheek 01', 'hearting'],
    faviconSvg: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%23DF3545'/%3E%3Ctext x='16' y='23' text-anchor='middle' font-family='Arial,sans-serif' font-weight='700' font-size='20' fill='%23FFFFFF'%3EB%3C/text%3E%3C/svg%3E",
  },
};

export const BRAND_LIST: BrandConfig[] = Object.values(BRANDS);

export function withBase(rel: string): string {
  const clean = rel.replace(/^\/+/, '');
  return `${BASE_PATH}${clean}`;
}

export function cleanName(name: string): string {
  return String(name || '').replace(/^(hince|BBIA)\s+/i, '').trim();
}

export function catGroupKey(u: Pick<IndexUnit, 'name' | 'product_type'>): 'cat_lip' | 'cat_eye' | 'cat_cheek' | 'cat_base' | 'cat_other' {
  const t = `${u.product_type || ''} ${u.name || ''}`.toLowerCase();
  if (/tint|gloss|lipstick|lip |môi|son/.test(t)) return 'cat_lip';
  if (/eye|mascara|liner|brow|aegyo|mắt|mày/.test(t)) return 'cat_eye';
  if (/cheek|blush|balm|highlighter|contour|má|tạo khối/.test(t)) return 'cat_cheek';
  if (/cushion|foundation|concealer|powder|primer|base|nền|phấn phủ|kem lót/.test(t)) return 'cat_base';
  return 'cat_other';
}
