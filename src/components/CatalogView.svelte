<script lang="ts">
  import { BRANDS, catGroupKey, cleanName } from '../lib/brands';
  import { norm } from '../lib/find';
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

  let kindFlt = $state<'all' | 'line' | 'collection'>('all');
  let catFlt = $state<string>('all');
  let q = $state('');

  const lines = $derived(idx.units.filter(u => u.kind === 'line'));
  const cols = $derived(idx.units.filter(u => u.kind === 'collection'));
  const catKeys = ['cat_lip', 'cat_eye', 'cat_cheek', 'cat_base', 'cat_other'] as const;

  const filtered = $derived.by(() => {
    const qn = norm(q);
    return idx.units.filter(u => {
      if (kindFlt !== 'all' && u.kind !== kindFlt) return false;
      if (catFlt !== 'all' && u.kind === 'line' && catGroupKey(u) !== catFlt) return false;
      if (catFlt !== 'all' && u.kind === 'collection') return false;
      if (!qn) return true;
      const hay = norm([
        u.name,
        u.id,
        u.product_type || '',
        u.use_when || '',
        ...(u.keys || []),
        ...(u.shades || []).map(s => `${s[0]} ${s[1]}`),
      ].join(' '));
      return hay.includes(qn);
    });
  });

  function dataUrl(rel?: string): string {
    if (!rel) return '';
    return `${bp}brands/${brandSlug}/${rel.replace(/^\//, '')}`;
  }

  function unitHref(id: string, hash = ''): string {
    return `${bp}${brandSlug}/${id}/${langSuffix}${hash}`;
  }
</script>

<div class="sheet">
  {#if brandSlug === 'bbia'}
    <div class="bbia-tab">
      <img src={dataUrl(brand.logoWhiteSvg)} alt="BBIA" />
    </div>
  {/if}

  <div class="spec-rail">
    <div class="spec-rail-left">
      <span class="spec-kv">PATH: <b>~/kv/{brandSlug}/catalog</b></span>
      <span class="spec-kv hide-sm">LINES: <b>{lines.length}</b></span>
      <span class="spec-kv hide-sm">COLLECTIONS: <b>{cols.length}</b></span>
    </div>
    <div class="spec-rail-right">
      <span class="spec-status"><span class="spec-dot" aria-hidden="true"></span> TOTAL: {idx.units.length}</span>
    </div>
  </div>

  <div class="sheet-inner">
    <nav class="crumb">
      <a href={`${bp}${brandSlug}/${langSuffix}`}>{brand.name}</a>
      <span class="crumb-sep">/</span>
      <span>{i18n.t('toc_catalog')}</span>
    </nav>

    <div class="kicker">{i18n.t('cat_kicker', { n: idx.units.length })}</div>
    <h1 class="cover-title">
      {@html brandSlug === 'hince'
        ? i18n.t('cat_title_hince', { lines: lines.length, cols: cols.length })
        : i18n.t('cat_title_bbia', { lines: lines.length, cols: cols.length })}
    </h1>
    <p class="cover-lead">{@html i18n.t('cat_lead', { brand: brand.name })}</p>

    <div class="cat-toolbar">
      <button type="button" class="pill-btn" class:is-active={kindFlt === 'all' && catFlt === 'all'} onclick={() => { kindFlt = 'all'; catFlt = 'all'; }}>
        {i18n.t('cat_flt_all', { n: idx.units.length })}
      </button>
      <button type="button" class="pill-btn" class:is-active={kindFlt === 'line' && catFlt === 'all'} onclick={() => { kindFlt = 'line'; catFlt = 'all'; }}>
        {i18n.t('cat_flt_lines', { n: lines.length })}
      </button>
      <button type="button" class="pill-btn" class:is-active={kindFlt === 'collection'} onclick={() => { kindFlt = 'collection'; catFlt = 'all'; }}>
        {i18n.t('cat_flt_cols', { n: cols.length })}
      </button>
      <input
        bind:value={q}
        class="cat-search"
        type="search"
        placeholder={i18n.t('cat_input_ph')}
      />
    </div>

    {#if kindFlt !== 'collection'}
      <div class="flt-bar" style="margin-bottom:18px;">
        {#each catKeys as ck}
          {@const cnt = lines.filter(u => catGroupKey(u) === ck).length}
          {#if cnt > 0}
            <button
              type="button"
              class="pill-btn"
              class:is-active={catFlt === ck}
              onclick={() => { catFlt = catFlt === ck ? 'all' : ck; kindFlt = catFlt === 'all' ? 'all' : 'line'; }}
            >
              {i18n.t(ck)} ({cnt})
            </button>
          {/if}
        {/each}
      </div>
    {/if}

    <div class="cat-grid">
      {#each filtered as u (u.id)}
        {@const img = dataUrl(u.preview || u.board)}
        {@const shadesCount = u.counts?.shades || 0}
        <article class="cat-card">
          <a class="cat-art" href={unitHref(u.id)}>
            {#if img}
              <img src={img} alt={u.name} loading="lazy" />
            {/if}
          </a>
          <div class="cat-body">
            <!-- Badge beside palette dots (never overlapping artwork) -->
            <div class="cat-row-top">
              <div class="cat-dots">
                {#each (u.palette_top || []).slice(0, 5) as hex}
                  <span class="cat-dot" style:background={hex} title={hex}></span>
                {/each}
              </div>
              <span class="badge" class:badge-accent={u.kind === 'collection'}>
                {u.kind === 'collection' ? i18n.t('kind_collection') : i18n.t('kind_line')}
              </span>
            </div>

            <a class="cat-title" href={unitHref(u.id)}>{cleanName(u.name)}</a>
            {#if u.use_when}
              <div class="cat-desc">{i18n.txUseWhen(u.id, u.use_when)}</div>
            {/if}

            <div class="cat-meta">
              {i18n.t('cat_card_meta', {
                shades: shadesCount ? i18n.t('cat_card_shades', { n: shadesCount }) : '',
                layouts: u.counts?.layouts || 0,
                els: u.counts?.elements || 0,
              })}
            </div>

            <div class="cat-links">
              <a href={unitHref(u.id)}>{i18n.t('cat_link_dossier')}</a>
              <span>·</span>
              <a href={unitHref(u.id, '#ch-layouts')}>{i18n.t('cat_link_layout')}</a>
              <span>·</span>
              <a href={unitHref(u.id, '#ch-assets')}>{i18n.t('cat_link_assets')}</a>
            </div>
          </div>
        </article>
      {/each}
    </div>
  </div>
</div>
