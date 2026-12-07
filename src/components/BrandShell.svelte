<script lang="ts">
  import { onMount } from 'svelte';
  import { BRANDS } from '../lib/brands';
  import { buildAIDesignBrief } from '../lib/brief';
  import { findUnit } from '../lib/find';
  import { i18n, studio } from '../lib/lang.svelte';
  import type { BrandFontsManifest, BrandIndex, BrandSlug, FormatsSpec, IndexUnit, LangCode, TemplateItem, UIDict, UnitDossier } from '../lib/types';
  import AIGuideView from './AIGuideView.svelte';
  import CatalogView from './CatalogView.svelte';
  import ConsoleDrawer from './ConsoleDrawer.svelte';
  import DossierView from './DossierView.svelte';
  import FormatsView from './FormatsView.svelte';
  import Lightbox from './Lightbox.svelte';
  import Sidebar from './Sidebar.svelte';
  import Toast from './Toast.svelte';
  import TopBar from './TopBar.svelte';

  interface Props {
    brandSlug: BrandSlug;
    pageKind: 'brand' | 'catalog' | 'formats' | 'ai-guide' | 'unit';
    activeId: string;
    basePath: string;
    uiDict: UIDict;
    idx: BrandIndex;
    allIndexes: Record<BrandSlug, BrandIndex>;
    fmt: FormatsSpec;
    brandFonts?: BrandFontsManifest;
    flatOrder: { id: string; href: string; label: string; kind: string }[];
    rec?: {
      base: string;
      md: string;
      jsonPath: string;
      meta?: IndexUnit;
      data: UnitDossier;
    };
    brandTemplates?: TemplateItem[];
  }

  let {
    brandSlug,
    pageKind,
    activeId,
    basePath,
    uiDict,
    idx,
    allIndexes,
    fmt,
    brandFonts,
    flatOrder,
    rec,
    brandTemplates = [],
  }: Props = $props();

  // Synchronous init so Astro SSR renders 100% Vietnamese static HTML and client hydrates seamlessly
  const unitIdForI18n = pageKind === 'brand' ? 'brand' : (pageKind === 'unit' ? activeId : (pageKind === 'formats' ? 'brand' : null));
  i18n.init({
    brand: brandSlug,
    unitId: unitIdForI18n,
    basePath,
    uiDict,
  });

  let mobileMenuOpen = $state(false);
  const bp = $derived(basePath.replace(/\/?$/, '/'));
  const flatIdx = $derived(flatOrder.findIndex(x => x.id === activeId));
  const prevHref = $derived(flatIdx > 0 ? flatOrder[flatIdx - 1].href : null);
  const nextHref = $derived(flatIdx >= 0 && flatIdx < flatOrder.length - 1 ? flatOrder[flatIdx + 1].href : null);
  const pagePos = $derived(flatIdx >= 0 ? `${String(flatIdx + 1).padStart(2, '0')}/${String(flatOrder.length).padStart(2, '0')}` : '');

  onMount(() => {
    studio.initTheme();
    const brand = BRANDS[brandSlug];
    // Expose unified browser agent API on window.KVAgentAPI
    (window as unknown as Record<string, unknown>).KVAgentAPI = {
      hubVersion: '5.2-astro7-svelte5',
      brand: brand.name,
      brandSlug,
      activeId,
      getLang: () => i18n.lang,
      setLang: (code: LangCode) => i18n.setLang(code, false),
      search: (q: string) => findUnit(q, idx, brandSlug),
      searchAllBrands: (q: string) => ({
        hince: findUnit(q, allIndexes.hince, 'hince'),
        bbia: findUnit(q, allIndexes.bbia, 'bbia'),
      }),
      getBrief: async (unitId: string, formatKey = '9x16', langOverride?: LangCode) => {
        const useLang = langOverride || i18n.lang;
        let jsonPath = 'brand/data.json';
        let md = 'brand/BRAND.md';
        let base = 'brand';
        let board: string | undefined;
        if (unitId && unitId !== 'brand') {
          const u = idx.units.find(x => x.id === unitId);
          if (!u) throw new Error(`Unit not found: ${unitId}`);
          jsonPath = u.data;
          md = u.md;
          base = u.data.replace(/\/data\.json$/, '');
          board = u.board;
        }
        const data = (rec && ((unitId === 'brand' && activeId === 'brand') || unitId === activeId))
          ? rec.data
          : await fetch(`${bp}brands/${brandSlug}/${jsonPath}`).then(r => r.json()) as UnitDossier;
        const dict = useLang === 'vi' ? {} : await i18n.loadUnitDict(brandSlug, useLang, unitId || 'brand');
        const tx = (s: string) => (useLang === 'vi' ? s : (dict[s.trim()] || s));
        return buildAIDesignBrief({
          brandName: brand.name,
          brandSlug,
          basePath: bp,
          rec: { base, md, jsonPath, board, data },
          idx,
          fmt,
          formatKey,
          lang: useLang,
          tx,
        });
      },
      endpoints: {
        hubBrands: `${bp}brands.json`,
        hubLlms: `${bp}llms.txt`,
        llms: `${bp}brands/${brandSlug}/llms.txt`,
        llmsFull: `${bp}brands/${brandSlug}/llms-full.txt`,
        agents: `${bp}brands/${brandSlug}/agents.json`,
        index: `${bp}brands/${brandSlug}/index.json`,
        formats: `${bp}brands/${brandSlug}/_shared/FORMATS.json`,
        fontsManifest: `${bp}brands/${brandSlug}/fonts/fonts.json`,
        fontsZip: brand.fontsReleaseUrl,
        driveAssetBrand: brand.driveAssetBrandUrl,
      },
    };
  });
</script>

<TopBar
  {brandSlug}
  {pageKind}
  {activeId}
  {basePath}
  {allIndexes}
  onToggleMenu={() => { mobileMenuOpen = !mobileMenuOpen; }}
/>

<div class="shell">
  <Sidebar
    {brandSlug}
    {idx}
    {activeId}
    {pageKind}
    {basePath}
    open={mobileMenuOpen}
    onClose={() => { mobileMenuOpen = false; }}
  />

  <main class="main">
    {#if (pageKind === 'brand' || pageKind === 'unit') && rec}
      <DossierView {brandSlug} {idx} {fmt} {brandFonts} {rec} {flatOrder} {basePath} />
    {:else if pageKind === 'catalog'}
      <CatalogView {brandSlug} {idx} {basePath} />
    {:else if pageKind === 'formats'}
      <FormatsView {brandSlug} {fmt} {brandTemplates} {basePath} />
    {:else if pageKind === 'ai-guide'}
      <AIGuideView {brandSlug} {idx} {basePath} />
    {/if}
  </main>
</div>

<ConsoleDrawer
  {brandSlug}
  {pageKind}
  {activeId}
  {basePath}
  {allIndexes}
  {fmt}
  {rec}
  {prevHref}
  {nextHref}
  {pagePos}
/>
<Lightbox />
<Toast />
