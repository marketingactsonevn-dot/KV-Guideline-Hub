<script lang="ts">
  import { BRANDS } from '../lib/brands';
  import { findUnit } from '../lib/find';
  import { i18n } from '../lib/lang.svelte';
  import type { BrandIndex, BrandSlug } from '../lib/types';

  interface Props {
    brandSlug: BrandSlug;
    idx: BrandIndex;
    basePath: string;
  }

  let { brandSlug, idx, basePath }: Props = $props();

  const bp = $derived(basePath.replace(/\/?$/, '/'));
  const brand = $derived(BRANDS[brandSlug]);
  const langSuffix = $derived(i18n.lang === 'vi' ? '' : `?lang=${i18n.lang}`);

  let testQ = $state('');
  let initBrand = $state('');
  $effect(() => {
    if (initBrand !== brandSlug) {
      initBrand = brandSlug;
      testQ = brand.sampleQueries[0] || '';
    }
  });

  const testResult = $derived(testQ.trim() ? findUnit(testQ.trim(), idx, brandSlug) : null);

  function dataUrl(rel: string): string {
    return `${bp}brands/${brandSlug}/${rel.replace(/^\//, '')}`;
  }

  const endpoints = $derived([
    { path: 'llms.txt', href: dataUrl('llms.txt'), desc: i18n.t('ai_ep_llms') },
    { path: 'llms-full.txt', href: dataUrl('llms-full.txt'), desc: i18n.t('ai_ep_llms_full') },
    { path: 'agents.json', href: dataUrl('agents.json'), desc: i18n.t('ai_ep_agents') },
    { path: 'index.json', href: dataUrl('index.json'), desc: i18n.t('ai_ep_index') },
    { path: 'START_HERE.md', href: dataUrl('START_HERE.md'), desc: i18n.t('ai_ep_start') },
    { path: '_shared/FORMATS.json', href: dataUrl('_shared/FORMATS.json'), desc: i18n.t('ai_ep_formats') },
  ]);
</script>

<div class="sheet">
  {#if brandSlug === 'bbia'}
    <div class="bbia-tab">
      <img src={dataUrl(brand.logoWhiteSvg)} alt="BBIA" />
    </div>
  {/if}

  <div class="spec-rail">
    <div class="spec-rail-left">
      <span class="spec-kv">PATH: <b>~/kv/{brandSlug}/ai-api</b></span>
      <span class="spec-kv hide-sm">ENGINE: <b>find.ts == find.py</b></span>
      <span class="spec-kv hide-sm">ISOLATION: <b>BRAND-ONLY</b></span>
    </div>
    <div class="spec-rail-right">
      <span class="spec-status"><span class="spec-dot" aria-hidden="true"></span> ZERO-JS READY</span>
    </div>
  </div>

  <div class="sheet-inner">
    <nav class="crumb">
      <a href={`${bp}${brandSlug}/${langSuffix}`}>{brand.name}</a>
      <span class="crumb-sep">/</span>
      <span>{i18n.t('toc_ai_guide')}</span>
    </nav>

    <div class="kicker">{i18n.t('ai_kicker')}</div>
    <h1 class="cover-title">
      {@html brandSlug === 'hince' ? i18n.t('ai_title_hince') : i18n.t('ai_title_bbia')}
    </h1>
    <p class="cover-lead">{@html i18n.t('ai_lead', { brand: brand.name })}</p>

    <!-- CH. 01 MACHINE ENDPOINTS -->
    <section class="chapter">
      <div class="ch-head">
        <div class="ch-num">CH. 01 · ZERO-JS STATIC ENDPOINTS</div>
        <h2 class="ch-title">{i18n.t('ai_ch1_t')}</h2>
        <p class="ch-sub">{i18n.t('ai_ch1_s')}</p>
      </div>

      <div class="ep-grid">
        {#each endpoints as ep}
          <a class="ep-card" href={ep.href} target="_blank" rel="noopener">
            <span class="ep-path">brands/{brandSlug}/{ep.path}</span>
            <span class="ep-desc">{@html ep.desc}</span>
          </a>
        {/each}
        <a class="ep-card" href={`${bp}brands.json`} target="_blank" rel="noopener">
          <span class="ep-path">/brands.json</span>
          <span class="ep-desc">Multi-Brand Hub Discovery Manifest (strict per-brand isolation)</span>
        </a>
        <a class="ep-card" href={`${bp}llms.txt`} target="_blank" rel="noopener">
          <span class="ep-path">/llms.txt</span>
          <span class="ep-desc">Root Hub llmstxt.org directory linking each isolated brand subtree</span>
        </a>
      </div>

      <div class="callout">
        {@html i18n.t('ai_url_tip')}
      </div>
    </section>

    <!-- CH. 02 LIVE FIND.TS TESTER -->
    <section class="chapter">
      <div class="ch-head">
        <div class="ch-num">CH. 02 · LIVE QUERY TESTER</div>
        <h2 class="ch-title">{i18n.t('ai_ch2_t')}</h2>
        <p class="ch-sub">{i18n.t('ai_ch2_s')}</p>
      </div>

      <div class="ai-tester">
        <div class="ai-tester-row">
          <input
            bind:value={testQ}
            class="ai-tester-input"
            type="text"
            placeholder={brand.sampleQueries[0]}
          />
          <button
            type="button"
            class="btn btn-primary"
            onclick={() => { if (testResult) i18n.copy(JSON.stringify(testResult, null, 2), i18n.t('toast_ai_json')); }}
          >
            {i18n.t('ai_btn_copy')}
          </button>
        </div>

        <div class="typo-presets">
          {#each brand.sampleQueries as sq}
            <button type="button" class="pill-btn" class:is-active={testQ === sq} onclick={() => { testQ = sq; }}>
              {sq}
            </button>
          {/each}
        </div>

        {#if testResult}
          <pre class="ai-pre">{JSON.stringify(testResult, null, 2)}</pre>
        {/if}
      </div>
    </section>

    <!-- CH. 03 OFFLINE KIT ZIP -->
    <section class="chapter">
      <div class="ch-head">
        <div class="ch-num">CH. 03 · OFFLINE KIT v4</div>
        <h2 class="ch-title">{i18n.t('ai_ch3_t')}</h2>
        <p class="ch-sub">{i18n.t('ai_ch3_s')}</p>
      </div>

      <a class="btn btn-primary" href={brand.releaseUrl} target="_blank" rel="noopener">
        {i18n.t('ai_btn_zip', { brand: brand.name })}
      </a>
    </section>
  </div>
</div>
