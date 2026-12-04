<script lang="ts">
  import { onMount } from 'svelte';
  import { BRANDS, cleanName } from '../lib/brands';
  import { buildAIDesignBrief, buildCSSTokens, fmtVal } from '../lib/brief';
  import { findUnit, norm } from '../lib/find';
  import { findCatalogFonts, formatBytes, getUnitKitFonts, resolveExternalFontLink } from '../lib/fonts';
  import { i18n, lightbox } from '../lib/lang.svelte';
  import { asArr, type BrandFontsManifest, type BrandIndex, type BrandSlug, type ElementItem, type FormatsSpec, type IndexUnit, type SearchResult, type TemplateItem, type UnitDossier } from '../lib/types';
  import { buildStoreZip, triggerBlobDownload } from '../lib/zip';
  import LayoutCard from './LayoutCard.svelte';

  interface Props {
    brandSlug: BrandSlug;
    idx: BrandIndex;
    fmt: FormatsSpec;
    brandFonts?: BrandFontsManifest;
    rec: {
      base: string;
      md: string;
      jsonPath: string;
      meta?: IndexUnit;
      data: UnitDossier;
    };
    flatOrder: { id: string; href: string; label: string; kind: string }[];
    basePath: string;
  }

  let { brandSlug, idx, fmt, brandFonts, rec, flatOrder, basePath }: Props = $props();

  const bp = $derived(basePath.replace(/\/?$/, '/'));
  const brand = $derived(BRANDS[brandSlug]);
  const langSuffix = $derived(i18n.lang === 'vi' ? '' : `?lang=${i18n.lang}`);
  const d = $derived(rec.data);
  const isBrand = $derived(d.kind === 'brand' || rec.base === 'brand');
  const unitDataBase = $derived(`${bp}brands/${brandSlug}/${rec.base}`);

  /* Reactive UI State */
  let leadExpanded = $state(false);
  let briefOpen = $state(false);
  let briefWrapEl = $state<HTMLDivElement | null>(null);
  let activeCh = $state<'overview' | 'type' | 'layouts' | 'assets' | 'rules'>('overview');
  let showAllChapters = $state(false);
  let typoInput = $state('');
  let elOriginFlt = $state<'all' | 'hq_psd' | 'bcpp_designed_kit' | 'bcpp_spec_vector'>('all');
  let elTypeFlt = $state<string>('all');
  let elStageDark = $state(false);
  let elShowAll = $state(false);
  let searchHit = $state<SearchResult | null>(null);
  let fontDirQuery = $state('');
  let unitFontsPacking = $state(false);

  const hitShadeCodes = $derived(new Set((searchHit?.shades || []).map(s => norm(s[0]))));

  onMount(() => {
    // Support hash deep-links like #ch-layouts, #ch-fonts or #ch-assets
    const h = location.hash.replace(/^#/, '');
    if (h === 'ch-type' || h === 'ch-fonts') activeCh = 'type';
    else if (h === 'ch-layouts') activeCh = 'layouts';
    else if (h === 'ch-assets') activeCh = 'assets';
    else if (h === 'ch-rules') activeCh = 'rules';
    if (h === 'ch-fonts') {
      requestAnimationFrame(() => {
        document.getElementById('ch-fonts')?.scrollIntoView({ behavior: 'instant' });
      });
    }

    // Handle ?q= search query parameter
    const params = new URLSearchParams(location.search);
    const q = (params.get('q') || '').trim();
    if (q) {
      const res = findUnit(q, idx, brandSlug);
      // Emit machine-readable JSON into <script id="kv-search-result">
      let el = document.getElementById('kv-search-result');
      if (!el) {
        el = document.createElement('script');
        el.id = 'kv-search-result';
        el.setAttribute('type', 'application/json');
        document.head.appendChild(el);
      }
      el.textContent = JSON.stringify(res, null, 2);

      // If on brand master page and ?q= matched a specific unit, auto-jump to it!
      if (isBrand && res.match && res.match.id !== 'brand') {
        const lang = params.get('lang');
        const nextUrl = `${bp}${brandSlug}/${res.match.id}/?q=${encodeURIComponent(q)}${lang ? `&lang=${encodeURIComponent(lang)}` : ''}`;
        location.replace(nextUrl);
        return;
      }
      searchHit = res;
    }
  });

  function onDocClick(e: MouseEvent) {
    if (briefOpen && briefWrapEl && !briefWrapEl.contains(e.target as Node)) {
      briefOpen = false;
    }
  }

  function dataUrl(rel?: string): string {
    if (!rel) return '';
    return `${bp}brands/${brandSlug}/${rel.replace(/^\//, '')}`;
  }

  function fontFileUrl(rel?: string): string {
    if (!rel) return '';
    const encoded = rel.replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/');
    return `${bp}brands/${brandSlug}/${encoded}`;
  }

  function unitFile(rel?: string): string {
    if (!rel) return '';
    if (/^(https?:|data:|\/)/.test(rel)) return rel;
    return `${unitDataBase}/${rel.replace(/^\//, '')}`;
  }

  function unitHref(id: string): string {
    return id === 'brand' ? `${bp}${brandSlug}/${langSuffix}` : `${bp}${brandSlug}/${id}/${langSuffix}`;
  }

  /* Derived normalized data collections */
  const txFn = (s: string) => i18n.tx(s);
  const sigs = $derived(asArr(d.signature));
  const shades = $derived(asArr(d.shades));
  const palette = $derived(asArr(d.palette));
  const gradients = $derived(asArr(d.gradients));
  const letterings = $derived(asArr(d.lettering));
  const typos = $derived(asArr(d.typography));
  const layouts = $derived(asArr(d.layouts));
  const templates = $derived(asArr(d.templates));
  const refs = $derived(asArr(d.refs));
  const dos = $derived(asArr(d.do));
  const donts = $derived(asArr(d.dont));
  const openQs = $derived(asArr(d.open));
  const decisions = $derived(asArr(d.resolved_decisions));

  /* Sort elements with HQ gốc first */
  const originRank = (o?: string) => (o === 'hq_psd' ? 0 : o === 'bcpp_designed_kit' ? 1 : 2);
  const elementsSorted = $derived.by(() => {
    return asArr(d.elements).slice().sort((a, b) => originRank(a.origin) - originRank(b.origin));
  });

  const elOriginCounts = $derived.by(() => {
    const c = { hq_psd: 0, bcpp_designed_kit: 0, bcpp_spec_vector: 0 };
    for (const el of elementsSorted) {
      if (el.origin === 'hq_psd') c.hq_psd++;
      else if (el.origin === 'bcpp_designed_kit') c.bcpp_designed_kit++;
      else c.bcpp_spec_vector++;
    }
    return c;
  });

  const elTypeCounts = $derived.by(() => {
    const map: Record<string, number> = {};
    for (const el of elementsSorted) {
      const tp = (el.type || 'khác').toLowerCase();
      map[tp] = (map[tp] || 0) + 1;
    }
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  });

  const elementsFiltered = $derived.by(() => {
    return elementsSorted.filter(el => {
      if (elOriginFlt !== 'all') {
        const org = el.origin === 'hq_psd' ? 'hq_psd' : el.origin === 'bcpp_designed_kit' ? 'bcpp_designed_kit' : 'bcpp_spec_vector';
        if (org !== elOriginFlt) return false;
      }
      if (elTypeFlt !== 'all' && (el.type || 'khác').toLowerCase() !== elTypeFlt) return false;
      return true;
    });
  });

  const elementsVisible = $derived(elShowAll ? elementsFiltered : elementsFiltered.slice(0, 12));
  const svgCount = $derived(elementsSorted.filter(e => e.svg).length);

  /* Related units */
  const parentUnit = $derived(d.extends ? idx.units.find(u => u.id === d.extends) : undefined);
  const appliesUnits = $derived(asArr(d.applies_to_lines).map(id => idx.units.find(u => u.id === id)).filter(Boolean) as IndexUnit[]);
  const relatedCols = $derived((rec.meta?.collections || []).map(id => idx.units.find(u => u.id === id)).filter(Boolean) as IndexUnit[]);

  /* Cover visual — prefer clean portrait/4:5 over wide landscape deck slides */
  const coverImg = $derived.by(() => {
    if (rec.meta?.preview) return dataUrl(rec.meta.preview);
    if (isBrand && brandSlug === 'hince') {
      const portrait = refs.find(r => r.file?.includes('deck_p01_cover_photo'));
      if (portrait?.file) return unitFile(portrait.file);
    }
    if (rec.meta?.board) return dataUrl(rec.meta.board);
    if (refs[0]?.file) return unitFile(refs[0].file);
    return '';
  });
  const boardImg = $derived(rec.meta?.board ? dataUrl(rec.meta.board) : '');

  /* Smart deduplicated signature palette for Cover Barcode (no repeated whites/beiges!) */
  let hoveredSw = $state<{ hex: string; role: string } | null>(null);
  function hexToRgb(h: string): [number, number, number] | null {
    const m = /^#?([0-9a-f]{6})$/i.exec((h || '').trim());
    if (!m) return null;
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const barcodeSwatches = $derived.by(() => {
    const scored = palette
      .map((c, idx) => {
        const rgb = hexToRgb(c.hex);
        if (!rgb) return null;
        const lum = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
        const sat = Math.max(...rgb) - Math.min(...rgb);
        const roleLow = (c.role || c.name || '').toLowerCase();
        const isPrimary = /brand|chính|nhấn|accent|hero|tiêu đề|logo|signature|chữ ký/.test(roleLow);
        const isPureBg = lum > 236 && sat < 18;
        const prio = (isPrimary ? 0 : 10) + (isPureBg ? 20 : 0) + (sat < 14 && lum > 215 ? 8 : 0) + idx * 0.01;
        return { hex: c.hex.toUpperCase(), role: c.role || c.name || '', rgb, prio, isPureBg };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => a.prio - b.prio);

    const picked: typeof scored = [];
    for (const item of scored) {
      if (picked.length >= 7) break;
      const tooClose = picked.some(p => {
        const dr = p.rgb[0] - item.rgb[0];
        const dg = p.rgb[1] - item.rgb[1];
        const db = p.rgb[2] - item.rgb[2];
        return Math.hypot(dr, dg, db) < 28;
      });
      if (!tooClose) picked.push(item);
    }
    if (picked.length < 4) {
      for (const item of scored) {
        if (picked.length >= 6) break;
        if (!picked.some(p => p.hex === item.hex)) picked.push(item);
      }
    }
    return picked;
  });

  /* Concise editorial chapter tab labels that NEVER clip even at 1120px */
  const tabCopy = $derived(i18n.lang === 'en' ? {
    c1: isBrand ? '01 · Identity' : '01 · Overview',
    c2: '02 · Type & SVG',
    c3: `03 · Layout (${layouts.length})`,
    c4: '04 · Assets',
    c5: '05 · Rules',
    all: showAllChapters ? 'Tabs' : 'View all',
    boardShort: 'Board',
    gridShort: 'Grid 8px',
    catShort: 'Catalog ↗',
  } : i18n.lang === 'ko' ? {
    c1: isBrand ? '01 · 아이덴티티' : '01 · 개요',
    c2: '02 · 타이포',
    c3: `03 · 레이아웃 (${layouts.length})`,
    c4: '04 · 그래픽',
    c5: '05 · 규정',
    all: showAllChapters ? '탭 보기' : '전체',
    boardShort: '보드 보기',
    gridShort: '8px 그리드',
    catShort: '카탈로그 ↗',
  } : {
    c1: isBrand ? '01 · Nhận diện' : '01 · Tổng quan',
    c2: '02 · Chữ & SVG',
    c3: `03 · Layout (${layouts.length})`,
    c4: '04 · Đồ họa',
    c5: '05 · Quy chuẩn',
    all: showAllChapters ? 'Theo tab' : 'Tất cả',
    boardShort: 'Xem Board',
    gridShort: 'Grid 8px',
    catShort: 'Thư viện ↗',
  });

  /* Typography helper */
  const typoPresets = $derived(i18n.tList(brandSlug === 'hince' ? 'presets_hince' : 'presets_bbia'));

  const unitKitFonts = $derived(getUnitKitFonts(typos, brandFonts));
  const unitKitBytes = $derived(unitKitFonts.reduce((acc, f) => acc + (f.bytes || 0), 0));
  const filteredBrandFonts = $derived.by(() => {
    const list = brandFonts?.fonts || [];
    const q = fontDirQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(f =>
      f.file.toLowerCase().includes(q) ||
      f.family.toLowerCase().includes(q) ||
      (f.roles || '').toLowerCase().includes(q)
    );
  });

  const fontCopy = $derived(i18n.lang === 'en' ? {
    barTitle: 'Font Kit & Downloads',
    unitUsed: `${unitKitFonts.length} kit font${unitKitFonts.length === 1 ? '' : 's'} used on this page`,
    brandTotal: `${brandFonts?.total_files || 0} verified Vietnamese fonts in ${brand.name} kit`,
    dlUnit: unitFontsPacking
      ? 'Packing fonts…'
      : unitKitFonts.length === 1
        ? `↓ Download page font (${formatBytes(unitKitBytes)})`
        : `↓ Download all page fonts (${unitKitFonts.length} files · ${formatBytes(unitKitBytes)})`,
    dlAllBrand: `↓ All ${brand.name} fonts (.zip · ${formatBytes(brand.fontsZipBytes)})`,
    driveMirror: 'Drive ASSET_BRAND ↗',
    dirSummary: `Full ${brand.name} Font Directory (${brandFonts?.total_files || 0} files · Vietnamese verified)`,
    dirFilterPh: 'Filter font family, filename or unit…',
    thFamily: 'Family',
    thFile: 'Font file',
    thSize: 'Size',
    thVn: 'VN Check',
    thDl: 'Download',
    vnOk: '0 missing',
    letteringBadge: 'Lettering PNG/SVG',
    toastDone: (n: number, name: string) => `Downloaded ${n} font file${n === 1 ? '' : 's'} (${name})`,
    toastErr: 'Could not bundle fonts — use the direct file links or All Fonts ZIP.',
  } : i18n.lang === 'ko' ? {
    barTitle: '폰트 키트 & 다운로드',
    unitUsed: `이 페이지 사용 키트 폰트 ${unitKitFonts.length}개`,
    brandTotal: `${brand.name} 베트남어 검증 폰트 ${brandFonts?.total_files || 0}개`,
    dlUnit: unitFontsPacking
      ? '폰트 묶는 중…'
      : unitKitFonts.length === 1
        ? `↓ 이 페이지 폰트 받기 (${formatBytes(unitKitBytes)})`
        : `↓ 이 페이지 폰트 모두 받기 (${unitKitFonts.length}개 · ${formatBytes(unitKitBytes)})`,
    dlAllBrand: `↓ ${brand.name} 전체 폰트 (.zip · ${formatBytes(brand.fontsZipBytes)})`,
    driveMirror: 'Drive ASSET_BRAND ↗',
    dirSummary: `${brand.name} 전체 폰트 디렉토리 (${brandFonts?.total_files || 0}개 · 베트남어 검증 완료)`,
    dirFilterPh: '폰트명, 파일명, 용도 필터…',
    thFamily: '패밀리',
    thFile: '폰트 파일',
    thSize: '용량',
    thVn: 'VN 검증',
    thDl: '다운로드',
    vnOk: '누락 0',
    letteringBadge: '레터링 PNG/SVG',
    toastDone: (n: number, name: string) => `폰트 ${n}개 다운로드 완료 (${name})`,
    toastErr: '폰트 ZIP 생성 실패 — 개별 링크 또는 전체 폰트 ZIP을 사용하세요.',
  } : {
    barTitle: 'Kho Font & Tải nhanh',
    unitUsed: `${unitKitFonts.length} font trong kit dùng trên trang này`,
    brandTotal: `${brandFonts?.total_files || 0} font ${brand.name} đã duyệt tiếng Việt`,
    dlUnit: unitFontsPacking
      ? 'Đang đóng gói font…'
      : unitKitFonts.length === 1
        ? `↓ Tải font trang này (${formatBytes(unitKitBytes)})`
        : `↓ Tải tất cả font trang này (${unitKitFonts.length} file · ${formatBytes(unitKitBytes)})`,
    dlAllBrand: `↓ Tải trọn bộ font ${brand.name} (.zip · ${formatBytes(brand.fontsZipBytes)})`,
    driveMirror: 'Drive ASSET_BRAND ↗',
    dirSummary: `Danh mục đầy đủ Font ${brand.name} (${brandFonts?.total_files || 0} file · 0 lỗi dấu tiếng Việt)`,
    dirFilterPh: 'Lọc theo tên font, file hoặc dòng SP…',
    thFamily: 'Họ font',
    thFile: 'File font',
    thSize: 'Dung lượng',
    thVn: 'Tiếng Việt',
    thDl: 'Tải về',
    vnOk: '0 thiếu',
    letteringBadge: 'Lettering PNG/SVG',
    toastDone: (n: number, name: string) => `Đã tải ${n} file font (${name})`,
    toastErr: 'Không đóng gói được ZIP font — tải từng file hoặc gói trọn bộ bên cạnh.',
  });

  async function downloadUnitFonts() {
    if (unitFontsPacking || !unitKitFonts.length) return;
    unitFontsPacking = true;
    try {
      if (unitKitFonts.length === 1) {
        const f = unitKitFonts[0];
        const res = await fetch(fontFileUrl(f.path));
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        triggerBlobDownload(blob, f.file);
        i18n.showToast(fontCopy.toastDone(1, f.file));
        return;
      }
      const enc = new TextEncoder();
      const fetched = await Promise.all(
        unitKitFonts.map(async f => {
          const res = await fetch(fontFileUrl(f.path));
          if (!res.ok) throw new Error(`HTTP ${res.status} (${f.file})`);
          return { name: f.file, data: new Uint8Array(await res.arrayBuffer()) };
        }),
      );
      const readmeText = [
        `${brand.name} · ${cleanName(d.name)} — Unit Font Pack`,
        `Files included (${unitKitFonts.length}):`,
        ...unitKitFonts.map(f => `  - ${f.file} (${f.family}, ${formatBytes(f.bytes)})`),
        '',
        `Full ${brand.name} Font Kit ZIP: ${brand.fontsReleaseUrl}`,
        `Google Drive ASSET_BRAND mirror: ${brand.driveAssetBrandUrl}`,
      ].join('\n') + '\n';
      const zipName = `${brandSlug}-${isBrand ? 'brand' : d.id}-fonts.zip`;
      const blob = buildStoreZip([...fetched, { name: 'README.txt', data: enc.encode(readmeText) }]);
      triggerBlobDownload(blob, zipName);
      i18n.showToast(fontCopy.toastDone(unitKitFonts.length, zipName));
    } catch {
      i18n.showToast(fontCopy.toastErr);
    } finally {
      unitFontsPacking = false;
    }
  }

  function fontCss(fontKit?: string): string {
    const s = (fontKit || '').toLowerCase();
    if (s.includes('constantia')) return "'Constantia', Georgia, serif";
    if (s.includes('univers extended')) return "'SVN-Univers Extended', 'Be Vietnam Pro', sans-serif";
    if (s.includes('univers')) return "'SVN-Univers', 'Be Vietnam Pro', sans-serif";
    if (s.includes('crayon')) return "'FC-DK-Cool-Crayon', 'Be Vietnam Pro', sans-serif";
    if (s.includes('noto')) return "'Noto Sans', 'Be Vietnam Pro', sans-serif";
    return "var(--f-body)";
  }

  function previewPx(sz?: number | number[]): number {
    const raw = Array.isArray(sz) ? sz[0] : Number(sz || 28);
    if (!raw || Number.isNaN(raw)) return 20;
    return Math.min(34, Math.max(14, Math.round(raw * 0.42)));
  }

  function copyBrief(formatKey: string) {
    briefOpen = false;
    const txt = buildAIDesignBrief({
      brandName: brand.name,
      brandSlug,
      basePath: bp,
      rec: { base: rec.base, md: rec.md, jsonPath: rec.jsonPath, board: rec.meta?.board, data: d },
      idx,
      fmt,
      formatKey,
      lang: i18n.lang,
      tx: txFn,
    });
    i18n.copy(txt, i18n.t('toast_brief', { fmt: formatKey }));
  }

  function copyCssTokens() {
    i18n.copy(buildCSSTokens(brand.name, brandSlug, d, txFn), i18n.t('toast_css'));
  }

  async function copyHtml(t: TemplateItem) {
    try {
      const r = await fetch(unitFile(t.html));
      if (!r.ok) throw new Error('HTTP ' + r.status);
      i18n.copy(await r.text(), i18n.t('toast_html'));
    } catch {
      i18n.showToast(i18n.t('toast_html_err'));
    }
  }

  function originLabel(o?: string): string {
    if (o === 'hq_psd') return i18n.t('orig_hq');
    if (o === 'bcpp_designed_kit') return i18n.t('orig_kit');
    return i18n.t('orig_spec');
  }

  /* Folio prev / next */
  const flatIdx = $derived(flatOrder.findIndex(x => x.id === (isBrand ? 'brand' : d.id)));
  const prevItem = $derived(flatIdx > 0 ? flatOrder[flatIdx - 1] : null);
  const nextItem = $derived(flatIdx >= 0 && flatIdx < flatOrder.length - 1 ? flatOrder[flatIdx + 1] : null);

  function showCh(name: 'overview' | 'type' | 'layouts' | 'assets' | 'rules'): boolean {
    return showAllChapters || activeCh === name;
  }

  function openGallery(items: { src: string; cap: string }[], startIdx: number) {
    lightbox.show(items, startIdx);
  }
</script>

<svelte:document onclick={onDocClick} />

<article class="sheet">
  {#if brandSlug === 'bbia'}
    <div class="bbia-tab">
      <img src={dataUrl(brand.logoWhiteSvg)} alt="BBIA" />
    </div>
  {/if}

  <div class="spec-rail">
    <div class="spec-rail-left">
      <span class="spec-kv">PATH: <b>~/kv/{brandSlug}/{isBrand ? 'master' : d.id}</b></span>
      <span class="spec-kv hide-sm">TYPE: <b>{isBrand ? 'BRAND_MASTER' : (d.kind === 'collection' ? 'COLLECTION' : 'LINE')}</b></span>
      {#if shades.length}<span class="spec-kv hide-sm">SHADES: <b>{String(shades.length).padStart(2, '0')}</b></span>{/if}
      <span class="spec-kv hide-sm">GRID: <b>8PX</b></span>
    </div>
    <div class="spec-rail-right">
      <span class="spec-status" class:is-open={openQs.length > 0}>
        <span class="spec-dot" aria-hidden="true"></span>
        {openQs.length ? `OPEN: ${openQs.length}` : 'VERIFIED'}
      </span>
    </div>
  </div>

  <div class="sheet-inner">
    {#if searchHit && searchHit.match}
      <div class="search-hit-banner">
        <div>
          <strong>{i18n.t('search_hit_lbl')}:</strong> <code>{searchHit.query}</code>
          {#if searchHit.shades.length}
            · {i18n.t('sr_matched_shades')} <strong>{searchHit.shades.map(s => `${s[0]} ${s[1]}`).join(', ')}</strong>
          {/if}
        </div>
        <div class="search-hit-chain">
          <span style="font-size:12px;color:var(--ink-3);">{i18n.t('search_hit_order')}</span>
          {#each searchHit.read as p}
            <code>{p}</code>
          {/each}
        </div>
      </div>
    {/if}

    <!-- BREADCRUMB (shown on line/collection dossiers; skipped on Brand Master to avoid repeating PATH) -->
    {#if !isBrand}
      <nav class="crumb">
        <a href={`${bp}${brandSlug}/${langSuffix}`}>{brand.name}</a>
        <span class="crumb-sep">/</span>
        <a href={`${bp}${brandSlug}/catalog/${langSuffix}`}>{d.kind === 'collection' ? i18n.t('crumb_cols') : i18n.t('crumb_lines')}</a>
        <span class="crumb-sep">/</span>
        <span>{cleanName(d.name)}</span>
      </nav>
    {/if}

    <!-- COVER SPREAD -->
    <section class="cover-grid" class:no-media={!coverImg}>
      <div class="cover-col">
        <div class="kicker">
          {#if isBrand}
            {brand.name} · {brand.tagline}
          {:else if d.kind === 'collection'}
            {i18n.t('kind_collection_kicker')}
          {:else}
            {i18n.t('kind_line_kicker')}{d.product_type ? ` · ${i18n.txProductType(d.product_type)}` : ''}
          {/if}
        </div>

        <h1 class="cover-title">
          {#if isBrand}
            {brandSlug === 'hince' ? i18n.t('brand_title_hince') : i18n.t('brand_title_bbia')}
          {:else}
            {cleanName(d.name)}
          {/if}
        </h1>

        {#if d.story}
          <p class="cover-lead" class:is-clamped={!leadExpanded && d.story.length > 260}>
            {i18n.tx(d.story)}
          </p>
          {#if d.story.length > 260}
            <button type="button" class="link-more" onclick={() => { leadExpanded = !leadExpanded; }}>
              {leadExpanded ? i18n.t('read_less') : i18n.t('read_more')}
            </button>
          {/if}
        {/if}

        {#if parentUnit}
          <div class="rel-row">
            <span>{i18n.t('rel_base_line')}</span>
            <a class="rel-pill" href={unitHref(parentUnit.id)}>{cleanName(parentUnit.name)}</a>
          </div>
        {/if}
        {#if appliesUnits.length}
          <div class="rel-row">
            <span>{i18n.t('rel_applies')}</span>
            {#each appliesUnits as u (u.id)}
              <a class="rel-pill" href={unitHref(u.id)}>{cleanName(u.name)}</a>
            {/each}
          </div>
        {/if}
        {#if relatedCols.length}
          <div class="rel-row">
            <span>{i18n.t('rel_cols')}</span>
            {#each relatedCols as u (u.id)}
              <a class="rel-pill" href={unitHref(u.id)}>{cleanName(u.name)}</a>
            {/each}
          </div>
        {/if}

        <!-- Refined Signature Palette Barcode (deduplicated, frameless, live hex readout) -->
        {#if barcodeSwatches.length}
          <div class="pal-bar-wrap">
            <div class="pal-barcode" onmouseleave={() => { hoveredSw = null; }}>
              {#each barcodeSwatches as sw}
                <button
                  type="button"
                  class="pal-bar-chip"
                  style:background={sw.hex}
                  aria-label={`Copy ${sw.hex}`}
                  onmouseenter={() => { hoveredSw = { hex: sw.hex, role: i18n.tx(sw.role) }; }}
                  onfocus={() => { hoveredSw = { hex: sw.hex, role: i18n.tx(sw.role) }; }}
                  onclick={() => i18n.copy(sw.hex)}
                ></button>
              {/each}
            </div>
            <div class="pal-bar-readout">
              {#if hoveredSw}
                <span class="pal-read-dot" style:background={hoveredSw.hex}></span>
                <strong>{hoveredSw.hex}</strong>
                {#if hoveredSw.role}<span>· {hoveredSw.role}</span>{/if}
              {:else}
                <span>{barcodeSwatches.slice(0, 4).map(s => s.hex).join(' · ')}</span>
              {/if}
            </div>
          </div>
        {/if}

        <!-- Clean Hairline Typographic Spec Strip (1 crisp row, zero clunky boxes) -->
        <div class="metrics-inline">
          {#if isBrand}
            <span><b>{idx.units.filter(u => u.kind === 'line').length}</b> {i18n.lang === 'en' ? 'lines' : i18n.lang === 'ko' ? '라인' : 'dòng SP'}</span>
            <span class="m-sep">/</span>
            <span><b>{idx.units.filter(u => u.kind === 'collection').length}</b> {i18n.lang === 'en' ? 'collections' : i18n.lang === 'ko' ? '컬렉션' : 'BST'}</span>
            <span class="m-sep">/</span>
            <span><b>{elementsSorted.length}</b> {i18n.lang === 'en' ? 'assets' : i18n.lang === 'ko' ? '그래픽' : 'đồ họa'}</span>
            <span class="m-sep">/</span>
            <span><b>{layouts.length}</b> {i18n.lang === 'en' ? 'layouts' : i18n.lang === 'ko' ? '레이아웃' : 'layout'}</span>
            <span class="m-sep">/</span>
            <span><b>{templates.length}</b> HTML</span>
          {:else}
            {#if shades.length}<span><b>{shades.length}</b> {i18n.lang === 'en' ? 'shades' : i18n.lang === 'ko' ? '컬러' : 'màu'}</span><span class="m-sep">/</span>{/if}
            <span><b>{layouts.length}</b> {i18n.lang === 'en' ? 'layouts' : i18n.lang === 'ko' ? '레이아웃' : 'layout'}</span>
            <span class="m-sep">/</span>
            <span><b>{elementsSorted.length}</b> {i18n.lang === 'en' ? 'elements' : i18n.lang === 'ko' ? '요소' : 'element'}</span>
            {#if svgCount}<span class="m-sep">/</span><span><b>{svgCount}</b> SVG</span>{/if}
            {#if templates.length}<span class="m-sep">/</span><span><b>{templates.length}</b> HTML</span>{/if}
          {/if}
        </div>

        <div class="cover-actions">
          <div class="brief-wrap" bind:this={briefWrapEl}>
            <button type="button" class="btn btn-primary" onclick={() => { briefOpen = !briefOpen; }}>
              {i18n.t('btn_brief_ai')}
            </button>
            {#if briefOpen}
              <div class="brief-menu">
                <div class="brief-menu-head">{i18n.t('brief_menu_head')}</div>
                <button type="button" class="brief-opt" onclick={() => copyBrief('9x16')}>
                  <span>{i18n.t('fmt_9x16')}</span><code>9:16</code>
                </button>
                <button type="button" class="brief-opt" onclick={() => copyBrief('4x5')}>
                  <span>{i18n.t('fmt_4x5')}</span><code>4:5</code>
                </button>
                <button type="button" class="brief-opt" onclick={() => copyBrief('1x1')}>
                  <span>{i18n.t('fmt_1x1')}</span><code>1:1</code>
                </button>
                <button type="button" class="brief-opt" onclick={() => copyBrief('16x9')}>
                  <span>{i18n.t('fmt_16x9')}</span><code>16:9</code>
                </button>
              </div>
            {/if}
          </div>

          {#if boardImg}
            <button type="button" class="btn" onclick={() => lightbox.showSingle(boardImg, `${d.name} · Visual Board`)}>
              {tabCopy.boardShort}
            </button>
          {/if}

          <a class="btn" href={`${bp}${brandSlug}/formats/${langSuffix}`}>
            {tabCopy.gridShort}
          </a>

          {#if isBrand}
            <a class="btn" href={`${bp}${brandSlug}/catalog/${langSuffix}`}>
              {tabCopy.catShort}
            </a>
          {/if}
        </div>
      </div>

      {#if coverImg}
        <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
        <figure class="cover-media" onclick={() => lightbox.showSingle(coverImg, cleanName(d.name))}>
          <img src={coverImg} alt={cleanName(d.name)} />
          <span class="cover-zoom-pill" aria-hidden="true">⤢ Zoom</span>
        </figure>
      {/if}
    </section>

    <!-- CHAPTER NAVIGATION TABS -->
    <nav class="ch-tabs" aria-label="Dossier chapters">
      <button type="button" class="ch-tab" class:is-active={!showAllChapters && activeCh === 'overview'} onclick={() => { showAllChapters = false; activeCh = 'overview'; }}>
        {tabCopy.c1}
      </button>
      <button type="button" class="ch-tab" class:is-active={!showAllChapters && activeCh === 'type'} onclick={() => { showAllChapters = false; activeCh = 'type'; }}>
        {tabCopy.c2}
      </button>
      <button type="button" class="ch-tab" class:is-active={!showAllChapters && activeCh === 'layouts'} onclick={() => { showAllChapters = false; activeCh = 'layouts'; }}>
        {tabCopy.c3}
      </button>
      <button type="button" class="ch-tab" class:is-active={!showAllChapters && activeCh === 'assets'} onclick={() => { showAllChapters = false; activeCh = 'assets'; }}>
        {tabCopy.c4}
      </button>
      <button type="button" class="ch-tab" class:is-active={!showAllChapters && activeCh === 'rules'} onclick={() => { showAllChapters = false; activeCh = 'rules'; }}>
        {tabCopy.c5}
      </button>
      <button type="button" class="ch-tab ch-tab-all" class:is-active={showAllChapters} onclick={() => { showAllChapters = !showAllChapters; }}>
        {tabCopy.all}
      </button>
    </nav>

    <!-- ==================== CHAPTER 01: OVERVIEW, LOGO & COLORS ==================== -->
    {#if showCh('overview')}
      <section class="chapter" id="ch-overview">
        <div class="ch-head">
          <div class="ch-num">CH. 01</div>
          <h2 class="ch-title">{isBrand ? i18n.t('ch_overview_brand_title') : i18n.t('ch_overview_title')}</h2>
          <p class="ch-sub">{isBrand ? i18n.t('ch_overview_brand_sub') : i18n.t('ch_overview_sub')}</p>
        </div>

        {#if d.use_when}
          <div class="callout">
            <strong>{i18n.t('scope_label')}</strong> {i18n.tx(d.use_when)}
          </div>
        {/if}

        {#if d.hex_priority_rule}
          <div class="callout">{i18n.tx(d.hex_priority_rule)}</div>
        {/if}

        {#if sigs.length}
          <div class="sec-block">
            <div class="sec-head">
              <span class="sec-kicker">{i18n.t('sig_kicker')}</span>
            </div>
            <ul class="sig-list">
              {#each sigs.slice(0, 6) as s}
                <li>{fmtVal(s, txFn)}</li>
              {/each}
            </ul>
            {#if sigs.length > 6}
              <details class="kv-fold">
                <summary>{i18n.t('sig_more', { n: sigs.length - 6 })}</summary>
                <ul class="sig-list">
                  {#each sigs.slice(6) as s}
                    <li>{fmtVal(s, txFn)}</li>
                  {/each}
                </ul>
              </details>
            {/if}
          </div>
        {/if}

        <!-- Brand Logo System -->
        {#if d.logo?.versions?.length}
          <div class="sec-block">
            <div class="sec-head">
              <span class="sec-kicker">{i18n.t('logo_kicker')}</span>
            </div>
            <div class="logo-specs">
              {#if d.logo.ratio}
                <div class="spec-box">
                  <div class="spec-lbl">{i18n.t('logo_ratio')}</div>
                  <div class="spec-val">{fmtVal(d.logo.ratio, txFn)}</div>
                </div>
              {/if}
              {#if d.logo.clearspace}
                <div class="spec-box">
                  <div class="spec-lbl">{i18n.t('logo_clearspace')}</div>
                  <div class="spec-val">{fmtVal(d.logo.clearspace, txFn)}</div>
                </div>
              {/if}
              {#if d.logo.min_size}
                <div class="spec-box">
                  <div class="spec-lbl">{i18n.t('logo_min_size')}</div>
                  <div class="spec-val">{fmtVal(d.logo.min_size, txFn)}</div>
                </div>
              {/if}
            </div>

            <div class="logo-grid">
              {#each d.logo.versions as v}
                {@const isWhite = /white/i.test(`${v.file} ${v.colour || ''}`)}
                {@const src = unitFile(v.file)}
                <div class="logo-card">
                  <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
                  <div class="logo-stage" class:is-dark={isWhite} onclick={() => lightbox.showSingle(src, v.file)}>
                    <img src={src} alt={v.use || v.file} loading="lazy" />
                  </div>
                  <div class="logo-foot">
                    <div>{i18n.tx(v.use || v.colour || v.file)}</div>
                    <div class="logo-dl">
                      {#if v.svg}
                        <a class="btn btn-sm btn-primary" href={unitFile(v.svg)} download>{i18n.t('dl_svg')}</a>
                      {/if}
                      <a class="btn btn-sm" href={src} download>WebP</a>
                    </div>
                  </div>
                </div>
              {/each}
            </div>
          </div>
        {/if}

        {#if d.logo_placement?.length}
          <div class="sec-block">
            <div class="sec-head">
              <span class="sec-kicker">{i18n.t('logo_pos_kicker')}</span>
            </div>
            <div class="table-wrap">
              <table class="kv-table">
                <thead>
                  <tr>
                    <th>{i18n.t('th_format')}</th>
                    <th>{i18n.t('th_position')}</th>
                    <th>{i18n.t('th_width')}</th>
                    <th>{i18n.t('th_margin')}</th>
                    <th>{i18n.t('th_platform_note')}</th>
                  </tr>
                </thead>
                <tbody>
                  {#each d.logo_placement as lp}
                    <tr>
                      <td><strong>{lp.format}</strong></td>
                      <td>{i18n.tx(lp.position || '')}</td>
                      <td style="font-family:var(--mono);">{lp.width_frac || '—'}</td>
                      <td style="font-family:var(--mono);">{lp.margin_frac || '—'}</td>
                      <td>{i18n.tx(lp.platform_note || '')}</td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            </div>
          </div>
        {/if}

        <!-- Catalog Shades -->
        {#if shades.length}
          <div class="sec-block">
            <div class="sec-head">
              <span class="sec-kicker">{i18n.t('shades_kicker', { n: shades.length })}</span>
              <span class="sec-hint">{i18n.t('click_copy_shade')}</span>
            </div>
            <div class="shade-grid">
              {#each shades as sh}
                {@const isHit = sh.code ? hitShadeCodes.has(norm(sh.code)) : false}
                <button
                  type="button"
                  class="shade-chip"
                  class:is-hit={isHit}
                  onclick={() => i18n.copy(`${sh.code || ''} ${sh.name || ''}${sh.hex ? ' ' + sh.hex : ''}`.trim())}
                >
                  <span class="shade-dot" style:background={sh.hex || '#E8DFDD'}></span>
                  <span class="shade-info">
                    <span class="shade-code" style="display:block;">{sh.code || '—'} {sh.hex ? `· ${sh.hex}` : ''}</span>
                    <span class="shade-name" style="display:block;">{sh.name || ''}</span>
                  </span>
                </button>
              {/each}
            </div>
          </div>
        {/if}

        <!-- Palette Swatches -->
        {#if palette.length}
          <div class="sec-block">
            <div class="sec-head">
              <div>
                <span class="sec-kicker">{i18n.t('palette_kicker')}</span>
                <span class="sec-hint" style="margin-left:8px;">{i18n.t('click_copy_hex')}</span>
              </div>
              <button type="button" class="btn btn-sm" onclick={copyCssTokens}>{i18n.t('btn_copy_css')}</button>
            </div>
            <div class="pal-grid">
              {#each palette.slice(0, 12) as c}
                <button type="button" class="swatch-card" onclick={() => i18n.copy(c.hex)}>
                  <div class="swatch-color" style:background={c.hex}>
                    <span class="swatch-hex-badge">{c.hex}</span>
                  </div>
                  <div class="swatch-body">
                    <div class="swatch-role">{i18n.tx(c.role || c.name || 'Color')}</div>
                    <div class="swatch-use">{i18n.tx(c.use || c.usage || '')}</div>
                  </div>
                </button>
              {/each}
            </div>
            {#if palette.length > 12}
              <details class="kv-fold">
                <summary>{i18n.t('palette_more', { n: palette.length - 12 })}</summary>
                <div class="pal-grid">
                  {#each palette.slice(12) as c}
                    <button type="button" class="swatch-card" onclick={() => i18n.copy(c.hex)}>
                      <div class="swatch-color" style:background={c.hex}>
                        <span class="swatch-hex-badge">{c.hex}</span>
                      </div>
                      <div class="swatch-body">
                        <div class="swatch-role">{i18n.tx(c.role || c.name || 'Color')}</div>
                        <div class="swatch-use">{i18n.tx(c.use || c.usage || '')}</div>
                      </div>
                    </button>
                  {/each}
                </div>
              </details>
            {/if}
          </div>
        {/if}

        <!-- Gradients -->
        {#if gradients.length}
          <div class="sec-block">
            <div class="sec-head">
              <span class="sec-kicker">{i18n.t('grad_kicker')}</span>
              <span class="sec-hint">{i18n.t('click_copy_grad')}</span>
            </div>
            <div class="grad-grid">
              {#each gradients as gr}
                {@const stops = (gr.stops || []).map(s => `${s[0]} ${Math.round(Number(s[1]) <= 1 ? Number(s[1]) * 100 : Number(s[1]))}%`).join(', ')}
                {@const css = `linear-gradient(${gr.angle ?? 180}deg, ${stops})`}
                <button type="button" class="grad-card" onclick={() => i18n.copy(css)}>
                  <div class="grad-bar" style:background={css}></div>
                  <div class="grad-meta">
                    <div class="grad-name">{i18n.tx(gr.name || 'Gradient')}</div>
                    <div class="grad-css">{css}</div>
                  </div>
                </button>
              {/each}
            </div>
          </div>
        {/if}
      </section>
    {/if}

    <!-- ==================== CHAPTER 02: LETTERING & TYPOGRAPHY ==================== -->
    {#if showCh('type')}
      <section class="chapter" id="ch-type">
        <div class="ch-head">
          <div class="ch-num">CH. 02</div>
          <h2 class="ch-title">{i18n.t('ch_type_title')}</h2>
          <p class="ch-sub">{i18n.t('ch_type_sub')}</p>
        </div>

        {#if d.campaign_lettering_rule}
          <div class="callout">{i18n.tx(d.campaign_lettering_rule)}</div>
        {/if}
        {#if d.cabbit_font_rule}
          <div class="callout">{i18n.tx(d.cabbit_font_rule)}</div>
        {/if}

        {#if letterings.length}
          <div class="sec-block">
            <div class="sec-head">
              <span class="sec-kicker">{i18n.t('let_kicker')}</span>
              <span class="sec-hint">{i18n.t('let_hint')}</span>
            </div>

            {#each letterings as L}
              {@const assetUrl = L.asset ? unitFile(L.asset) : ''}
              {@const svgUrl = L.svg ? unitFile(L.svg) : ''}
              {@const letDonts = asArr(L.dont)}
              <article class="let-card">
                <div class="let-head">
                  <div>
                    <div class="let-title">{L.text || L.id}</div>
                    {#if L.font_original}
                      <div class="let-sub">{i18n.t('let_source')} {L.font_original}</div>
                    {/if}
                  </div>
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                    {#if svgUrl}
                      <span class="badge badge-hq">{L.svg_source === 'hq' ? i18n.t('svg_orig') : i18n.t('svg_trace')}</span>
                      <a class="btn btn-sm btn-primary" href={svgUrl} download>{i18n.t('dl_svg')}</a>
                    {/if}
                    {#if assetUrl}
                      <a class="btn btn-sm" href={assetUrl} download>WebP</a>
                    {/if}
                  </div>
                </div>

                {#if assetUrl || svgUrl}
                  {@const previewSrc = assetUrl || svgUrl}
                  {@const tone = L.ink_tone || 'color'}
                  {@const lightSrc = L.light_stage_asset ? unitFile(L.light_stage_asset) : previewSrc}
                  {@const darkSrc = L.dark_stage_asset ? unitFile(L.dark_stage_asset) : previewSrc}
                  {@const lightInvert = !L.light_stage_asset && tone === 'light'}
                  {@const darkInvert = !L.dark_stage_asset && tone === 'dark'}
                  {@const darkChroma = !L.dark_stage_asset && tone === 'deep_color'}
                  {@const lightNote = L.light_stage_asset
                    ? (i18n.lang === 'en' ? ' · Dark variant' : i18n.lang === 'ko' ? ' · 다크 원본' : ' · Bản tối gốc')
                    : lightInvert
                      ? (i18n.lang === 'en' ? ' · Inverted dark preview' : i18n.lang === 'ko' ? ' · 반전 미리보기' : ' · Đảo đen (preview)')
                      : ''}
                  {@const darkNote = L.dark_stage_asset
                    ? (i18n.lang === 'en' ? ' · White variant' : i18n.lang === 'ko' ? ' · 화이트 원본' : ' · Bản trắng gốc')
                    : darkInvert
                      ? (i18n.lang === 'en' ? ' · Inverted white preview' : i18n.lang === 'ko' ? ' · 화이트 반전' : ' · Đảo trắng (preview)')
                      : darkChroma
                        ? (i18n.lang === 'en' ? ' · Hue-safe dark preview' : i18n.lang === 'ko' ? ' · 색상 보정 미리보기' : ' · Đảo sáng giữ màu (preview)')
                        : ''}
                  <div class="let-stages">
                    <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
                    <div class="let-stage light" class:is-stone={tone === 'pale_color'} onclick={() => lightbox.showSingle(lightSrc, L.text || L.id || '')}>
                      <span class="stage-tag">{i18n.t('stage_light')}{lightNote}</span>
                      <img src={lightSrc} class:inv-dark={lightInvert} alt={L.text || L.id} loading="lazy" />
                    </div>
                    <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
                    <div class="let-stage dark" onclick={() => lightbox.showSingle(darkSrc, L.text || L.id || '')}>
                      <span class="stage-tag">{i18n.t('stage_dark')}{darkNote}</span>
                      <img src={darkSrc} class:inv-white={darkInvert} class:inv-chroma={darkChroma} alt={L.text || L.id} loading="lazy" />
                    </div>
                  </div>
                {:else}
                  <div style="padding:14px 15px;font-size:12.5px;color:var(--ink-3);border-bottom:1px solid var(--rule);">
                    {i18n.t('let_no_asset')}
                  </div>
                {/if}

                <div class="let-body">
                  {#if L.desc}<p style="margin:0 0 6px;">{i18n.tx(L.desc)}</p>{/if}
                  {#if L.when}<p style="margin:0 0 6px;"><strong>{i18n.t('label_when')}</strong> {i18n.tx(L.when)}</p>{/if}
                  {#if letDonts.length}
                    <ul style="margin:6px 0 0;padding-left:18px;color:#A62D37;">
                      {#each letDonts as dt}
                        <li>{i18n.tx(dt)}</li>
                      {/each}
                    </ul>
                  {/if}

                  {#if L.recipe || L.ai_prompt || L.svg_note || (L.variants && L.variants.length)}
                    <details class="kv-fold">
                      <summary>{i18n.t('let_more')}</summary>
                      {#if L.recipe}<p style="margin:0 0 8px;"><strong>{i18n.t('label_recipe')}</strong> {i18n.tx(L.recipe)}</p>{/if}
                      {#if L.svg_note}<p style="margin:0 0 8px;"><strong>{i18n.t('label_svg_note')}</strong> {i18n.tx(L.svg_note)}</p>{/if}
                      {#if L.ai_prompt}
                        <div style="margin-bottom:8px;">
                          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                            <strong>AI Prompt</strong>
                            <button type="button" class="btn btn-sm" onclick={() => i18n.copy(L.ai_prompt || '')}>{i18n.t('btn_copy_prompt')}</button>
                          </div>
                          <pre style="background:var(--paper);padding:8px 10px;border:1px solid var(--rule);">{L.ai_prompt}</pre>
                        </div>
                      {/if}
                      {#if L.variants?.length}
                        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
                          <strong>{i18n.t('label_variants')}</strong>
                          {#each L.variants as vf}
                            <a class="pill-btn" href={unitFile(vf)} target="_blank" rel="noopener">{vf.split('/').pop()}</a>
                          {/each}
                        </div>
                      {/if}
                    </details>
                  {/if}
                </div>
              </article>
            {/each}
          </div>
        {/if}

        <!-- Live Typography Tester & Font Downloads -->
        {#if typos.length || brandFonts}
          <div class="sec-block" id="ch-fonts">
            <div class="sec-head">
              <span class="sec-kicker">{i18n.t('typo_kicker')}</span>
              <span class="sec-hint">{typos.length ? i18n.t('typo_hint', { n: typos.length }) : fontCopy.brandTotal}</span>
            </div>

            {#if brandFonts}
              <div class="font-kit-bar" data-font-kit-bar>
                <div class="font-kit-info">
                  <span class="font-kit-title">{fontCopy.barTitle}</span>
                  <span class="font-kit-meta">
                    {#if !isBrand && unitKitFonts.length}
                      <b>{fontCopy.unitUsed}</b> ·
                    {/if}
                    {fontCopy.brandTotal}
                  </span>
                </div>
                <div class="font-kit-actions">
                  {#if !isBrand && unitKitFonts.length > 0}
                    <button
                      type="button"
                      class="btn btn-sm btn-primary"
                      data-dl-unit-fonts
                      disabled={unitFontsPacking}
                      onclick={downloadUnitFonts}
                    >
                      {fontCopy.dlUnit}
                    </button>
                  {/if}
                  <a
                    class="btn btn-sm"
                    class:btn-primary={isBrand || unitKitFonts.length === 0}
                    data-dl-brand-fonts
                    href={brand.fontsReleaseUrl}
                    target="_blank"
                    rel="noopener"
                  >
                    {fontCopy.dlAllBrand}
                  </a>
                  <a
                    class="btn btn-sm"
                    href={brand.driveAssetBrandUrl}
                    target="_blank"
                    rel="noopener"
                  >
                    {fontCopy.driveMirror}
                  </a>
                </div>
              </div>
            {/if}

            {#if typos.length}
              <div class="typo-tester">
                <div class="typo-input-row">
                  <input
                    bind:value={typoInput}
                    class="typo-input"
                    type="text"
                    placeholder={i18n.t('typo_tester_ph')}
                  />
                  {#if typoInput}
                    <button type="button" class="btn btn-sm" onclick={() => { typoInput = ''; }}>
                      {i18n.t('typo_reset')}
                    </button>
                  {/if}
                </div>
                <div class="typo-presets">
                  {#each typoPresets as pr}
                    <button type="button" class="pill-btn" class:is-active={typoInput === pr} onclick={() => { typoInput = pr; }}>
                      {pr}
                    </button>
                  {/each}
                </div>
              </div>

              <div class="typo-list">
                {#each typos as t}
                  {@const catFonts = findCatalogFonts(t.font_kit_file, brandFonts)}
                  {@const extLink = catFonts.length === 0 ? resolveExternalFontLink(t.font_kit, t.font_original) : null}
                  {@const firstExt = catFonts.find(f => f.external_url)}
                  <div class="typo-row">
                    <div class="typo-meta">
                      <span class="typo-role">{i18n.tx(t.role)}</span>
                      {#if t.font_kit}<code>{t.font_kit}</code>{/if}
                      {#if catFonts.length}
                        {#each catFonts as cf (cf.file)}
                          <a
                            class="font-dl-pill"
                            href={fontFileUrl(cf.path)}
                            download={cf.file}
                            title={`${cf.family} · ${cf.file} (${formatBytes(cf.bytes)})`}
                          >
                            ↓ {cf.file} <span class="font-dl-sz">{formatBytes(cf.bytes)}</span>
                          </a>
                        {/each}
                        {#if firstExt?.external_url}
                          <a class="font-dl-pill is-ext" href={firstExt.external_url} target="_blank" rel="noopener">
                            {firstExt.external_label || 'Google Fonts'} ↗
                          </a>
                        {/if}
                      {:else if extLink}
                        <a class="font-dl-pill is-ext" href={extLink.url} target="_blank" rel="noopener">
                          ↓ {extLink.label} ↗
                        </a>
                      {:else if t.font_kit && /png only|lettering/i.test(t.font_kit)}
                        <span class="font-dl-pill is-muted">{fontCopy.letteringBadge}</span>
                      {/if}
                      {#if t.size_px_at_1080}
                        <span>size@1080: {Array.isArray(t.size_px_at_1080) ? t.size_px_at_1080.join('/') : t.size_px_at_1080} px</span>
                      {/if}
                      {#if t.tracking != null}<span>tracking: {t.tracking}</span>{/if}
                      {#if t.color}<span>color: <code>{t.color}</code></span>{/if}
                    </div>
                    <div
                      class="typo-preview"
                      style:font-family={fontCss(t.font_kit)}
                      style:font-size={`${previewPx(t.size_px_at_1080)}px`}
                      style:font-variant-numeric={brandSlug === 'hince' ? 'lining-nums' : 'normal'}
                    >
                      {typoInput || i18n.tx(t.sample || `${brand.name} · ${d.name} · 0123456789`)}
                    </div>
                  </div>
                {/each}
              </div>
            {/if}

            {#if brandFonts?.fonts?.length}
              <details class="kv-fold font-dir-fold" open={isBrand}>
                <summary>{fontCopy.dirSummary}</summary>
                <div class="font-dir-toolbar">
                  <input
                    bind:value={fontDirQuery}
                    class="cat-search"
                    type="search"
                    placeholder={fontCopy.dirFilterPh}
                    aria-label={fontCopy.dirFilterPh}
                  />
                  <span class="font-dir-count">{filteredBrandFonts.length}/{brandFonts.total_files}</span>
                </div>
                <div class="table-wrap">
                  <table class="kv-table font-dir-table">
                    <thead>
                      <tr>
                        <th>{fontCopy.thFamily}</th>
                        <th>{fontCopy.thFile}</th>
                        <th>{fontCopy.thSize}</th>
                        <th>{fontCopy.thVn}</th>
                        <th>{fontCopy.thDl}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {#each filteredBrandFonts as f (f.file)}
                        <tr>
                          <td><strong>{f.family}</strong></td>
                          <td><code>{f.file}</code></td>
                          <td style="font-family:var(--mono);white-space:nowrap;">{formatBytes(f.bytes)}</td>
                          <td><span class="badge badge-hq">✓ {fontCopy.vnOk}</span></td>
                          <td>
                            <div class="font-dir-dl">
                              <a class="font-dl-pill" href={fontFileUrl(f.path)} download={f.file}>
                                ↓ {f.file.split('.').pop()?.toLowerCase()}
                              </a>
                              {#if f.external_url}
                                <a class="font-dl-pill is-ext" href={f.external_url} target="_blank" rel="noopener">
                                  Google ↗
                                </a>
                              {/if}
                            </div>
                          </td>
                        </tr>
                      {/each}
                    </tbody>
                  </table>
                </div>
              </details>
            {/if}
          </div>
        {/if}
      </section>
    {/if}

    <!-- ==================== CHAPTER 03: LAYOUTS & 8 PX GRID ==================== -->
    {#if showCh('layouts')}
      <section class="chapter" id="ch-layouts">
        <div class="ch-head">
          <div class="ch-num">CH. 03</div>
          <h2 class="ch-title">{i18n.t('ch_layout_title')}</h2>
          <p class="ch-sub">{i18n.t('ch_layout_sub')}</p>
        </div>

        {#each layouts as lay, li (lay.id || li)}
          <LayoutCard layout={lay} index={li} {unitDataBase} />
        {/each}
      </section>
    {/if}

    <!-- ==================== CHAPTER 04: GRAPHIC SYSTEM, ELEMENTS & TEMPLATES ==================== -->
    {#if showCh('assets')}
      <section class="chapter" id="ch-assets">
        <div class="ch-head">
          <div class="ch-num">CH. 04</div>
          <h2 class="ch-title">{i18n.t('ch_assets_title')}</h2>
          <p class="ch-sub">{i18n.t('ch_assets_sub')}</p>
        </div>

        <!-- Graphic System Rules -->
        {#if d.graphic_system}
          {@const gs = d.graphic_system}
          <div class="sec-block">
            <div class="sec-head">
              <span class="sec-kicker">{i18n.t('gs_kicker')}</span>
              <span class="sec-hint">{i18n.t('gs_hint')}</span>
            </div>
            <div class="gs-box">
              {#if gs.dna}<div class="gs-dna">{i18n.tx(gs.dna)}</div>{/if}

              {#if gs.density && Object.keys(gs.density).length}
                <div class="gs-dens">
                  {#each Object.entries(gs.density) as [fk, fv]}
                    <div class="gs-dens-item">
                      <div class="gs-dens-k">{i18n.t('gs_format_prefix', { k: fk })}</div>
                      <div style="color:var(--ink-2);margin-top:3px;">{i18n.tx(fv)}</div>
                    </div>
                  {/each}
                </div>
              {/if}

              <div class="gs-cols">
                {#if asArr(gs.layer_rules).length || gs.surface_pairing}
                  <div class="gs-col">
                    <h4>{i18n.t('gs_layers_h')}</h4>
                    <ul>
                      {#each asArr(gs.layer_rules) as lr}
                        <li>{i18n.tx(lr)}</li>
                      {/each}
                    </ul>
                    {#if gs.surface_pairing}
                      <p style="margin:8px 0 0;color:var(--ink-2);">
                        <strong>{i18n.t('gs_surface_lbl')}</strong> {i18n.tx(gs.surface_pairing)}
                      </p>
                    {/if}
                  </div>
                {/if}
                {#if asArr(gs.recommended_combos).length}
                  <div class="gs-col">
                    <h4>{i18n.t('gs_combos_h')}</h4>
                    <ul>
                      {#each asArr(gs.recommended_combos) as rc}
                        <li>{i18n.tx(rc)}</li>
                      {/each}
                    </ul>
                  </div>
                {/if}
                {#if asArr(gs.forbidden).length}
                  <div class="gs-col is-forb">
                    <h4>{i18n.t('gs_forb_h')}</h4>
                    <ul>
                      {#each asArr(gs.forbidden) as fb}
                        <li>{i18n.tx(fb)}</li>
                      {/each}
                    </ul>
                  </div>
                {/if}
              </div>
            </div>
          </div>
        {/if}

        <!-- Elements Library (HQ first + filters + light/dark stage) -->
        {#if elementsSorted.length}
          <div class="sec-block">
            <div class="sec-head">
              <span class="sec-kicker">{i18n.t('el_kicker', { n: elementsSorted.length, svg: svgCount })}</span>
              <button type="button" class="pill-btn" class:is-active={elStageDark} onclick={() => { elStageDark = !elStageDark; }}>
                {elStageDark ? i18n.t('stage_dark') : i18n.t('stage_light')}
              </button>
            </div>

            <div class="flt-bar">
              <button type="button" class="pill-btn" class:is-active={elOriginFlt === 'all'} onclick={() => { elOriginFlt = 'all'; }}>
                {i18n.t('el_all_origins', { n: elementsSorted.length })}
              </button>
              {#if elOriginCounts.hq_psd}
                <button type="button" class="pill-btn" class:is-active={elOriginFlt === 'hq_psd'} onclick={() => { elOriginFlt = 'hq_psd'; }}>
                  {i18n.t('orig_hq')} ({elOriginCounts.hq_psd})
                </button>
              {/if}
              {#if elOriginCounts.bcpp_designed_kit}
                <button type="button" class="pill-btn" class:is-active={elOriginFlt === 'bcpp_designed_kit'} onclick={() => { elOriginFlt = 'bcpp_designed_kit'; }}>
                  {i18n.t('orig_kit')} ({elOriginCounts.bcpp_designed_kit})
                </button>
              {/if}
              {#if elOriginCounts.bcpp_spec_vector}
                <button type="button" class="pill-btn" class:is-active={elOriginFlt === 'bcpp_spec_vector'} onclick={() => { elOriginFlt = 'bcpp_spec_vector'; }}>
                  {i18n.t('orig_spec')} ({elOriginCounts.bcpp_spec_vector})
                </button>
              {/if}
            </div>

            {#if elTypeCounts.length > 1}
              <div class="flt-bar">
                <button type="button" class="pill-btn" class:is-active={elTypeFlt === 'all'} onclick={() => { elTypeFlt = 'all'; }}>
                  {i18n.t('el_all_types', { n: elementsSorted.length })}
                </button>
                {#each elTypeCounts as [tp, cnt]}
                  <button type="button" class="pill-btn" class:is-active={elTypeFlt === tp} onclick={() => { elTypeFlt = tp; }}>
                    {i18n.txElType(tp)} ({cnt})
                  </button>
                {/each}
              </div>
            {/if}

            <div class="el-grid">
              {#each elementsVisible as el, ei (el.id || el.name + ei)}
                {@const imgSrc = el.asset ? unitFile(el.asset) : (el.svg ? unitFile(el.svg) : '')}
                <article class="el-card">
                  {#if imgSrc}
                    <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
                    <div class="el-stage" class:is-dark={elStageDark} onclick={() => lightbox.showSingle(imgSrc, el.name)}>
                      <img src={imgSrc} alt={el.name} loading="lazy" />
                    </div>
                  {/if}
                  <div class="el-body">
                    <div class="el-tags">
                      <span class="badge" class:badge-hq={el.origin === 'hq_psd'}>{originLabel(el.origin)}</span>
                      {#if el.type}<span class="badge">{i18n.txElType(el.type)}</span>{/if}
                    </div>
                    <div class="el-name">{el.name}</div>
                    {#if el.desc}<div class="el-desc">{i18n.tx(el.desc)}</div>{/if}
                    {#if el.spec || el.when || el.placement}
                      <details class="kv-fold" style="padding:6px 9px;margin-top:4px;">
                        <summary style="font-size:11.5px;">{i18n.t('el_spec_sum')}</summary>
                        <div style="font-size:11.8px;color:var(--ink-2);display:flex;flex-direction:column;gap:4px;">
                          {#if el.spec}<div><strong>{i18n.t('el_lbl_spec')}</strong> {i18n.tx(el.spec)}</div>{/if}
                          {#if el.when}<div><strong>{i18n.t('el_lbl_when')}</strong> {i18n.tx(el.when)}</div>{/if}
                          {#if el.placement}<div><strong>{i18n.t('el_lbl_place')}</strong> {i18n.tx(el.placement)}</div>{/if}
                        </div>
                      </details>
                    {/if}
                    <div class="el-foot">
                      {#if el.svg}
                        <a class="btn btn-sm btn-primary" href={unitFile(el.svg)} download>SVG</a>
                      {/if}
                      {#if el.asset}
                        <a class="btn btn-sm" href={unitFile(el.asset)} download>WebP</a>
                      {/if}
                    </div>
                  </div>
                </article>
              {/each}
            </div>

            {#if !elShowAll && elementsFiltered.length > 12}
              <div style="margin-top:12px;text-align:center;">
                <button type="button" class="btn" onclick={() => { elShowAll = true; }}>
                  {i18n.t('el_show_all', { n: elementsFiltered.length })}
                </button>
              </div>
            {/if}
          </div>
        {/if}

        <!-- Ready-to-Use HTML Templates -->
        {#if templates.length}
          <div class="sec-block">
            <div class="sec-head">
              <span class="sec-kicker">{i18n.t('tpl_kicker')} ({templates.length})</span>
              <span class="sec-hint">{i18n.t('tpl_hint')}</span>
            </div>
            <div class="tpl-grid">
              {#each templates as t (t.id)}
                {@const prevSrc = unitFile(t.html.replace(/\.html$/i, '.webp'))}
                <article class="tpl-card">
                  <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
                  <div class="tpl-thumb" onclick={() => lightbox.showSingle(prevSrc, `${d.name} · ${t.id}`)}>
                    <img src={prevSrc} alt={t.id} loading="lazy" />
                  </div>
                  <div class="tpl-body">
                    <div class="tpl-head">
                      <span class="tpl-id">{t.id}</span>
                      {#if t.format}<span class="badge badge-accent">{t.format}</span>{/if}
                    </div>
                    {#if t.note}<div class="tpl-note">{i18n.tx(t.note)}</div>{/if}
                    <div class="tpl-actions">
                      <a class="btn btn-sm btn-primary" href={unitFile(t.html)} download>{i18n.t('btn_dl_html')}</a>
                      <button type="button" class="btn btn-sm" onclick={() => copyHtml(t)}>{i18n.t('btn_copy_code')}</button>
                      <a class="btn btn-sm" href={unitFile(t.html)} target="_blank" rel="noopener">{i18n.t('btn_open')}</a>
                    </div>
                  </div>
                </article>
              {/each}
            </div>
          </div>
        {/if}

        <!-- HQ Reference Gallery -->
        {#if refs.length}
          {@const refGallery = refs.map(r => ({ src: unitFile(r.file), cap: i18n.tx(r.shows || r.file) }))}
          <details class="kv-fold">
            <summary>{i18n.t('refs_sum', { n: refs.length })}</summary>
            <div class="ref-grid">
              {#each refs as r, ri}
                <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
                <div class="ref-card" onclick={() => openGallery(refGallery, ri)}>
                  <img src={unitFile(r.file)} alt={r.shows || r.file} loading="lazy" />
                  {#if r.shows}<div class="ref-cap">{i18n.tx(r.shows)}</div>{/if}
                </div>
              {/each}
            </div>
          </details>
        {/if}
      </section>
    {/if}

    <!-- ==================== CHAPTER 05: DO / DON'T, IMAGERY & VOICE ==================== -->
    {#if showCh('rules')}
      <section class="chapter" id="ch-rules">
        <div class="ch-head">
          <div class="ch-num">CH. 05</div>
          <h2 class="ch-title">{i18n.t('ch_rules_title')}</h2>
          <p class="ch-sub">{i18n.t('ch_rules_sub')}</p>
        </div>

        {#if dos.length || donts.length}
          <div class="dd-grid">
            <div class="dd-box do">
              <h3>✓ {i18n.t('do_head')}</h3>
              <ul>
                {#each dos as item}
                  <li>{fmtVal(item, txFn)}</li>
                {/each}
              </ul>
            </div>
            <div class="dd-box dont">
              <h3>✕ {i18n.t('dont_head')}</h3>
              <ul>
                {#each donts as item}
                  <li>{fmtVal(item, txFn)}</li>
                {/each}
              </ul>
            </div>
          </div>
        {/if}

        {#if d.imagery && Object.keys(d.imagery).length}
          <div class="sec-block">
            <div class="sec-head">
              <span class="sec-kicker">{i18n.t('imagery_kicker')}</span>
            </div>
            <div class="img-dl">
              {#each Object.entries(d.imagery) as [ik, iv]}
                <div class="img-dl-item">
                  <div class="img-dl-k">{i18n.txImgKey(ik)}</div>
                  <div class="img-dl-v">{fmtVal(iv, txFn)}</div>
                </div>
              {/each}
            </div>
          </div>
        {/if}

        {#if d.copy_voice}
          <div class="sec-block">
            <div class="sec-head">
              <span class="sec-kicker">{i18n.t('voice_kicker')}</span>
            </div>
            <div class="callout">{i18n.tx(d.copy_voice)}</div>
          </div>
        {/if}

        {#if openQs.length}
          <div class="callout" style="border-left-color:#C8404B;">
            <strong>{i18n.t('status_open_h')}</strong>
            <ul style="margin:6px 0 0;padding-left:18px;">
              {#each openQs as oq}<li>{i18n.tx(oq)}</li>{/each}
            </ul>
          </div>
        {:else}
          <div class="callout" style="border-left-color:#2A7B4F;">
            {@html i18n.t('status_closed')}
          </div>
        {/if}

        {#if decisions.length}
          <details class="kv-fold">
            <summary>{i18n.t('decisions_sum', { n: decisions.length })}</summary>
            <div class="table-wrap">
              <table class="kv-table">
                <thead>
                  <tr>
                    <th>{i18n.t('th_topic')}</th>
                    <th>{i18n.t('th_decision')}</th>
                    <th>{i18n.t('th_source')}</th>
                  </tr>
                </thead>
                <tbody>
                  {#each decisions as dec}
                    <tr>
                      <td><strong>{i18n.tx(dec.topic)}</strong></td>
                      <td>{i18n.tx(dec.decision)}</td>
                      <td>{i18n.tx(dec.source || '')}</td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            </div>
          </details>
        {/if}
      </section>
    {/if}
  </div>

  <!-- FOLIO FOOTER -->
  <footer class="folio">
    {#if prevItem}
      <a class="folio-btn" href={`${prevItem.href}${langSuffix}`}>
        <span class="folio-dir">{i18n.t('folio_prev')}</span>
        <span class="folio-lbl">{prevItem.label}</span>
      </a>
    {:else}
      <div></div>
    {/if}

    <div class="folio-mid">
      <span>{i18n.t('folio_page', { i: Math.max(1, flatIdx + 1), n: flatOrder.length })}</span>
      <a href={dataUrl(rec.md)} target="_blank" rel="noopener">MD</a>
      <a href={dataUrl(rec.jsonPath)} target="_blank" rel="noopener">JSON</a>
      <button type="button" onclick={() => i18n.copy(JSON.stringify(d, null, 2), i18n.t('toast_json'))}>
        {i18n.t('folio_copy_json')}
      </button>
    </div>

    {#if nextItem}
      <a class="folio-btn" style="text-align:right;" href={`${nextItem.href}${langSuffix}`}>
        <span class="folio-dir">{i18n.t('folio_next')}</span>
        <span class="folio-lbl">{nextItem.label}</span>
      </a>
    {:else}
      <div></div>
    {/if}
  </footer>
</article>
