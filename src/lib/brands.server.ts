import fs from 'node:fs';
import path from 'node:path';
import { catGroupKey, cleanName, withBase } from './brands';
import type { BrandFontsManifest, BrandIndex, BrandSlug, FormatsSpec, IndexUnit, UIDict, UnitDossier } from './types';

function brandDiskDir(slug: BrandSlug): string {
  return path.resolve(process.cwd(), 'public', 'brands', slug);
}

export function loadBrandIndex(slug: BrandSlug): BrandIndex {
  return JSON.parse(fs.readFileSync(path.join(brandDiskDir(slug), 'index.json'), 'utf8'));
}

export function loadBrandFormats(slug: BrandSlug): FormatsSpec {
  return JSON.parse(fs.readFileSync(path.join(brandDiskDir(slug), '_shared', 'FORMATS.json'), 'utf8'));
}

export function loadUIDict(slug: BrandSlug): UIDict {
  return JSON.parse(fs.readFileSync(path.join(brandDiskDir(slug), '_i18n', 'ui.json'), 'utf8'));
}

export function loadBrandFonts(slug: BrandSlug): BrandFontsManifest {
  return JSON.parse(fs.readFileSync(path.join(brandDiskDir(slug), 'fonts', 'fonts.json'), 'utf8'));
}

export function loadUnitDossier(slug: BrandSlug, id: string): {
  base: string;
  md: string;
  jsonPath: string;
  meta?: IndexUnit;
  data: UnitDossier;
} | null {
  const dir = brandDiskDir(slug);
  if (id === 'brand') {
    const data = JSON.parse(fs.readFileSync(path.join(dir, 'brand', 'data.json'), 'utf8')) as UnitDossier;
    return { base: 'brand', md: 'brand/BRAND.md', jsonPath: 'brand/data.json', data };
  }
  const idx = loadBrandIndex(slug);
  const meta = idx.units.find(u => u.id === id);
  if (!meta) return null;
  const base = meta.data.replace(/\/data\.json$/, '');
  const data = JSON.parse(fs.readFileSync(path.join(dir, meta.data), 'utf8')) as UnitDossier;
  return { base, md: meta.md, jsonPath: meta.data, meta, data };
}

export function buildFlatOrder(slug: BrandSlug, idx: BrandIndex): { id: string; href: string; label: string; kind: string }[] {
  const lines = idx.units.filter(u => u.kind === 'line');
  const cols = idx.units.filter(u => u.kind === 'collection');
  const order = ['cat_lip', 'cat_eye', 'cat_cheek', 'cat_base', 'cat_other'] as const;
  const groups: Record<string, IndexUnit[]> = {};
  for (const u of lines) {
    const k = catGroupKey(u);
    (groups[k] = groups[k] || []).push(u);
  }
  const out: { id: string; href: string; label: string; kind: string }[] = [
    { id: 'brand', href: withBase(`${slug}/`), label: 'Brand Master', kind: 'brand' },
    { id: 'catalog', href: withBase(`${slug}/catalog/`), label: 'Thư viện trực quan', kind: 'catalog' },
    { id: 'formats', href: withBase(`${slug}/formats/`), label: 'Design Grid & Khổ ảnh', kind: 'formats' },
    { id: 'ai-guide', href: withBase(`${slug}/ai-guide/`), label: 'Giao thức AI Agent', kind: 'ai-guide' },
  ];
  for (const ck of order) {
    for (const u of groups[ck] || []) {
      out.push({ id: u.id, href: withBase(`${slug}/${u.id}/`), label: cleanName(u.name), kind: 'line' });
    }
  }
  for (const u of cols) {
    out.push({ id: u.id, href: withBase(`${slug}/${u.id}/`), label: u.name, kind: 'collection' });
  }
  return out;
}
