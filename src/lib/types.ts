export type BrandSlug = 'hince' | 'bbia';
export type LangCode = 'vi' | 'en' | 'ko';

export interface BrandConfig {
  slug: BrandSlug;
  name: string;
  title: string;
  subtitle: Record<LangCode, string>;
  tagline: string;
  quote: string;
  accent: string;
  logoSvg: string;
  logoWhiteSvg: string;
  zipName: string;
  releaseUrl: string;
  fontsZipName: string;
  fontsZipBytes: number;
  fontsReleaseUrl: string;
  driveAssetBrandUrl: string;
  sampleQueries: string[];
  faviconSvg: string;
}

export interface FontCatalogEntry {
  file: string;
  path: string;
  family: string;
  bytes: number;
  missing_vn: number;
  roles: string;
  external_url: string | null;
  external_label: string | null;
}

export interface BrandFontsManifest {
  brand: string;
  slug: BrandSlug;
  version: string;
  release_tag: string;
  total_files: number;
  total_raw_bytes: number;
  zip_name: string;
  zip_bytes: number;
  zip_sha256: string;
  zip_url: string;
  drive_backup_url: string;
  fonts: FontCatalogEntry[];
}

export interface IndexUnit {
  id: string;
  kind: 'line' | 'collection';
  name: string;
  product_type?: string;
  use_when?: string;
  md: string;
  data: string;
  board?: string;
  preview?: string;
  extends?: string;
  lines?: string[];
  collections?: string[];
  keys?: string[];
  shades?: [string, string, string?][];
  palette_top?: string[];
  templates?: string[];
  counts?: {
    shades?: number;
    layouts?: number;
    elements?: number;
    svg?: number;
    templates?: number;
  };
}

export interface BrandIndex {
  brand: string;
  units: IndexUnit[];
}

export interface PaletteSwatch {
  hex: string;
  role?: string;
  name?: string;
  use?: string;
  usage?: string;
  pantone?: string;
}

export interface GradientItem {
  name?: string;
  angle?: number;
  stops: [string, number][];
}

export interface LogoVersion {
  file: string;
  svg?: string;
  colour?: string;
  use?: string;
}

export interface LogoPlacement {
  format: string;
  position?: string;
  width_frac?: string;
  margin_frac?: string;
  platform_note?: string;
}

export interface LetteringItem {
  id?: string;
  text?: string;
  font_original?: string;
  asset?: string;
  svg?: string;
  svg_source?: string;
  svg_note?: string;
  desc?: string;
  when?: string;
  recipe?: string;
  ai_prompt?: string;
  variants?: string[];
  svg_variants?: string[];
  dont?: string[] | string;
  ink_tone?: 'dark' | 'light' | 'deep_color' | 'pale_color' | 'color';
  dark_stage_asset?: string;
  light_stage_asset?: string;
}

export interface TypographyItem {
  role: string;
  font_kit?: string;
  font_kit_file?: string | null;
  font_original?: string;
  size_px_at_1080?: number | number[];
  tracking?: number | null;
  leading?: number | string;
  color?: string;
  sample?: string;
}

export interface DesignGrid {
  id: string;
  canvas: [number, number];
  baseline: number;
  columns: number;
  col_width: number;
  gutter: number;
  margin: { top: number; right: number; bottom: number; left: number };
  safe_zone?: [number, number, number, number];
  keep_clear?: [number, number, number, number];
  formula?: string;
  note?: string;
}

export interface ZoneItem {
  name: string;
  layer?: number;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  px?: [number, number, number, number];
  grid_cols?: string;
  content?: string;
  layer_note?: string;
}

export interface LayoutItem {
  id?: string;
  name?: string;
  format?: string;
  grid?: DesignGrid;
  ref?: string;
  rules?: string[] | string;
  zones?: ZoneItem[];
}

export interface GraphicSystem {
  dna?: string;
  density?: Record<string, string>;
  layer_rules?: string[] | string;
  surface_pairing?: string;
  recommended_combos?: string[] | string;
  forbidden?: string[] | string;
}

export interface ElementItem {
  id?: string;
  name: string;
  type?: string;
  origin?: 'hq_psd' | 'bcpp_designed_kit' | 'bcpp_spec_vector' | string;
  asset?: string;
  svg?: string;
  desc?: string;
  spec?: string;
  when?: string;
  placement?: string;
}

export interface TemplateItem {
  id: string;
  format?: string;
  html: string;
  uses?: string[] | string;
  note?: string;
}

export interface RefItem {
  file: string;
  shows?: string;
}

export interface ResolvedDecision {
  topic: string;
  decision: string;
  source?: string;
}

export interface UnitDossier {
  id: string;
  brand: string;
  kind: 'brand' | 'line' | 'collection';
  name: string;
  product_type?: string;
  extends?: string;
  applies_to_lines?: string[] | string;
  story?: string;
  use_when?: string;
  mood_keywords?: string[] | string;
  signature?: (string | Record<string, unknown>)[];
  hex_priority_rule?: string;
  cabbit_font_rule?: string;
  campaign_lettering_rule?: string;
  colors?: PaletteSwatch[] | Record<string, PaletteSwatch | PaletteSwatch[]>;
  palette?: PaletteSwatch[];
  gradients?: GradientItem[];
  shades?: { code?: string; name?: string; hex?: string }[];
  logo?: {
    ratio?: string;
    clearspace?: unknown;
    min_size?: unknown;
    versions?: LogoVersion[];
  };
  logo_placement?: LogoPlacement[];
  lettering?: LetteringItem[];
  typography?: TypographyItem[];
  layouts?: LayoutItem[];
  graphic_system?: GraphicSystem;
  elements?: ElementItem[];
  templates?: TemplateItem[];
  refs?: RefItem[];
  do?: (string | Record<string, unknown>)[];
  dont?: (string | Record<string, unknown>)[];
  imagery?: Record<string, unknown>;
  copy_voice?: string;
  open?: string[] | string;
  resolved_decisions?: ResolvedDecision[];
}

export interface FormatsSpec {
  note?: string;
  formats?: Record<string, { canvas: [number, number]; use: string }>;
  design_grids?: Record<string, DesignGrid>;
  safe_zones_9x16?: Record<string, { top?: number; bottom?: number; left?: number; right?: number; rule?: string; confidence?: string }>;
  grid_crops?: { rule?: string; [k: string]: unknown };
  youtube_thumbnail_16x9?: { canvas: [number, number]; keep_clear?: { bottom_right: [number, number, number, number] }; rule?: string };
  ecommerce_main_1x1?: Record<string, Record<string, unknown>>;
  universal_short_cover?: {
    canvas: [number, number];
    ratio: string;
    baseline: number;
    profile_grid_3x4: [number, number, number, number];
    square_core_1x1: [number, number, number, number];
    universal_title_box: [number, number, number, number];
    rule: string;
    brand_rules: Record<string, string>;
    archetypes?: Record<string, { id: string; name: string; ratio: string; when: string }[]>;
  };
  giveaway_formats?: {
    sns_principle?: string;
    feed_3x4: { canvas: [number, number]; grid: string; rule: string };
    story_9x16: { canvas: [number, number]; grid: string; rule: string };
    announcement_blocks: string[];
    winner_blocks: string[];
  };
}

export interface SearchMatch {
  id: string;
  kind: string;
  name: string;
  use_when?: string;
  product_type?: string;
  md: string;
  data: string;
  board?: string;
  preview?: string;
  palette_top?: string[];
  counts?: IndexUnit['counts'];
  templates?: string[];
  brandSlug?: BrandSlug;
  brandName?: string;
}

export interface SearchResult {
  query: string;
  match: SearchMatch | null;
  lines: string[];
  line_unclear: boolean;
  shades: [string, string, string?][];
  read: string[];
  also_close: { id: string; kind: string; name: string; use_when?: string; preview?: string; palette_top?: string[]; brandSlug?: BrandSlug }[];
  line_collections: { id: string; name: string }[];
  top_ranked?: { id: string; kind: string; name: string; score: number; product_type?: string; use_when?: string; preview?: string; brandSlug?: BrandSlug }[];
  message?: string;
}

export interface UIDict {
  langs: { code: LangCode; label: string; name: string }[];
  ui: Record<string, Record<LangCode, string | string[]>>;
  imagery_keys: Record<string, Record<LangCode, string>>;
  el_types: Record<string, Record<LangCode, string>>;
}

export function asArr<T>(v: T[] | T | null | undefined): T[] {
  if (Array.isArray(v)) return v;
  if (v == null || v === ('' as unknown)) return [];
  return [v];
}
