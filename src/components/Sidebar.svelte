<script lang="ts">
  import { onMount } from 'svelte';
  import { BRANDS, catGroupKey, cleanName } from '../lib/brands';
  import { i18n } from '../lib/lang.svelte';
  import type { BrandIndex, BrandSlug, IndexUnit } from '../lib/types';
  import { getStudioApps, type StudioAppEntry } from '../vendor/studio-ds/shell.js';

  interface Props {
    brandSlug: BrandSlug;
    idx: BrandIndex;
    activeId: string;
    basePath: string;
    open: boolean;
    onClose: () => void;
  }

  let { brandSlug, idx, activeId, basePath, open, onClose }: Props = $props();

  const bp = $derived(basePath.replace(/\/?$/, '/'));
  const brand = $derived(BRANDS[brandSlug]);
  const langSuffix = $derived(i18n.lang === 'vi' ? '' : `?lang=${i18n.lang}`);
  const envHubUrl = ((import.meta.env.PUBLIC_STUDIO_HUB_URL as string | undefined) || '').trim();
  const lines = $derived(idx.units.filter(u => u.kind === 'line'));
  const cols = $derived(idx.units.filter(u => u.kind === 'collection'));

  let clientReady = $state(false);
  onMount(() => { clientReady = true; });

  const suiteApps = $derived.by((): StudioAppEntry[] => {
    void clientReady;
    return getStudioApps({ activeId: 'kv', homeUrl: `${bp}${langSuffix}`, hubUrl: envHubUrl });
  });

  const catOrder = ['cat_lip', 'cat_eye', 'cat_cheek', 'cat_base', 'cat_other'] as const;
  const groupedLines = $derived.by(() => {
    const map: Record<string, IndexUnit[]> = {};
    for (const u of lines) {
      const k = catGroupKey(u);
      (map[k] = map[k] || []).push(u);
    }
    return map;
  });

  function pageHref(rel: string): string {
    return `${bp}${brandSlug}/${rel}${langSuffix}`;
  }

  function dataHref(rel: string): string {
    return `${bp}brands/${brandSlug}/${rel}`;
  }

  function iconHref(unitId: string): string {
    return `${bp}icons/${brandSlug}/${unitId}.webp`;
  }

  function onSuiteClick(e: MouseEvent, app: StudioAppEntry) {
    if (app.planned) {
      e.preventDefault();
      i18n.showToast(`${app.name} — planned`);
    } else {
      onClose();
    }
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
<div class="sb-backdrop" class:is-open={open} onclick={onClose}></div>

<aside class="sidebar" class:is-open={open} aria-label="Directory tree">
  <div class="sb-head">
    <span>TREE // <strong>{brand.name}</strong></span>
    <span>[{idx.units.length + 1}]</span>
  </div>

  <!-- Mobile Studio Suite Strip (visible <= 720px when topbar switcher collapses) -->
  <div class="sb-suite-mobile">
    <nav class="ds-app-switch" aria-label="Switch studio application">
      {#each suiteApps as app (app.id)}
        <a
          class="ds-app-btn"
          class:is-active={app.id === 'kv'}
          href={app.url}
          data-app-id={app.id}
          data-planned={app.planned ? 'true' : undefined}
          aria-current={app.id === 'kv' ? 'page' : undefined}
          onclick={(e) => onSuiteClick(e, app)}
        >
          {app.label}
        </a>
      {/each}
    </nav>
  </div>

  <nav class="sb-scroll">
    <div class="sb-sec">00 // {i18n.t('toc_sec_1').replace(/^I\s*·\s*/, '')}</div>
    <a class="sb-item" class:is-active={activeId === 'brand'} href={pageHref('')} onclick={onClose}>
      {#if activeId === 'brand'}<span class="sb-item-prefix">▸</span>{/if}
      <span class="sb-item-name">{i18n.t('toc_brand_master')}</span>
      <span class="sb-item-meta">00</span>
    </a>
    <a class="sb-item" class:is-active={activeId === 'catalog'} href={pageHref('catalog/')} onclick={onClose}>
      {#if activeId === 'catalog'}<span class="sb-item-prefix">▸</span>{/if}
      <span class="sb-item-name">{i18n.t('toc_catalog')}</span>
      <span class="sb-item-meta">{idx.units.length}</span>
    </a>
    <a class="sb-item" class:is-active={activeId === 'formats'} href={pageHref('formats/')} onclick={onClose}>
      {#if activeId === 'formats'}<span class="sb-item-prefix">▸</span>{/if}
      <span class="sb-item-name">{i18n.t('toc_formats')}</span>
      <span class="sb-item-meta">8px</span>
    </a>
    <a class="sb-item" class:is-active={activeId === 'ai-guide'} href={pageHref('ai-guide/')} onclick={onClose}>
      {#if activeId === 'ai-guide'}<span class="sb-item-prefix">▸</span>{/if}
      <span class="sb-item-name">{i18n.t('toc_ai_guide')}</span>
      <span class="sb-item-meta">API</span>
    </a>

    <div class="sb-sec">01 // {i18n.t('toc_sec_2').replace(/^II\s*·\s*/, '')} [{lines.length}]</div>
    {#each catOrder as ck}
      {@const items = groupedLines[ck] || []}
      {#if items.length}
        <div class="sb-cat">
          {i18n.t(ck)}
          <span>{items.length}</span>
        </div>
        {#each items as u (u.id)}
          <a class="sb-item sb-item-thumb" class:is-active={activeId === u.id} href={pageHref(`${u.id}/`)} onclick={onClose}>
            <span class="sb-icon" aria-hidden="true">
              <img src={iconHref(u.id)} alt="" loading="lazy" decoding="async" draggable="false" />
            </span>
            <span class="sb-item-name">{cleanName(u.name)}</span>
            {#if u.counts?.shades}
              <span class="sb-item-meta">{String(u.counts.shades).padStart(2, '0')}</span>
            {/if}
          </a>
        {/each}
      {/if}
    {/each}

    <div class="sb-sec">02 // {i18n.t('toc_sec_3').replace(/^III\s*·\s*/, '')} [{cols.length}]</div>
    {#each cols as u (u.id)}
      <a class="sb-item sb-item-thumb" class:is-active={activeId === u.id} href={pageHref(`${u.id}/`)} onclick={onClose}>
        {#if u.preview}
          <span class="sb-icon is-cover" aria-hidden="true">
            <img src={dataHref(u.preview)} alt="" loading="lazy" decoding="async" draggable="false" />
          </span>
        {/if}
        <span class="sb-item-name">{cleanName(u.name)}</span>
        {#if u.counts?.shades}
          <span class="sb-item-meta">{String(u.counts.shades).padStart(2, '0')}</span>
        {/if}
      </a>
    {/each}
  </nav>

  <div class="sb-foot">
    <div>{i18n.t('toc_footer_counts', { lines: lines.length, cols: cols.length })}</div>
    <div class="sb-foot-links">
      <a href={dataHref('START_HERE.md')} target="_blank" rel="noopener">START_HERE</a>
      <a href={dataHref('llms.txt')} target="_blank" rel="noopener">llms.txt</a>
      <a href={dataHref('agents.json')} target="_blank" rel="noopener">agents.json</a>
      <a href={`${bp}brands.json`} target="_blank" rel="noopener">brands.json</a>
    </div>
  </div>
</aside>
