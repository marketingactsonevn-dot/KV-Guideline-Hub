<script lang="ts">
  import { onMount } from 'svelte';
  import { BRANDS, BRAND_LIST } from '../lib/brands';
  import { findUnit } from '../lib/find';
  import { i18n, LANG_SHORT, studio } from '../lib/lang.svelte';
  import type { BrandIndex, BrandSlug, LangCode, SearchResult } from '../lib/types';
  import { getStudioApps, type StudioAppEntry } from '../vendor/studio-ds/shell.js';

  interface Props {
    brandSlug: BrandSlug | 'hub';
    pageKind: 'hub' | 'brand' | 'catalog' | 'formats' | 'ai-guide' | 'unit';
    activeId?: string;
    basePath: string;
    allIndexes: Record<BrandSlug, BrandIndex>;
    onToggleMenu?: () => void;
  }

  let { brandSlug, pageKind, activeId = '', basePath, allIndexes, onToggleMenu }: Props = $props();

  const bp = $derived(basePath.replace(/\/?$/, '/'));
  const langSuffix = $derived(i18n.lang === 'vi' ? '' : `?lang=${i18n.lang}`);
  const activeBrand = $derived(brandSlug === 'hub' ? null : BRANDS[brandSlug]);
  const envHubUrl = ((import.meta.env.PUBLIC_STUDIO_HUB_URL as string | undefined) || '').trim();

  let clientReady = $state(false);
  let langOpen = $state(false);
  let cmdOpen = $state(false);
  let cmdQuery = $state('');
  let cmdScope = $state<'current' | 'all'>('current');
  let cmdSel = $state(0);
  let cmdInputEl = $state<HTMLInputElement | null>(null);
  let langWrapEl = $state<HTMLDivElement | null>(null);

  onMount(() => {
    clientReady = true;
  });

  const suiteApps = $derived.by((): StudioAppEntry[] => {
    void clientReady;
    return getStudioApps({
      activeId: 'kv',
      homeUrl: `${bp}${langSuffix}`,
      hubUrl: envHubUrl,
    });
  });

  const siblingSuiteApps = $derived(suiteApps.filter(a => a.id !== 'kv' && !a.planned));

  $effect(() => {
    cmdScope = brandSlug === 'hub' ? 'all' : 'current';
  });

  $effect(() => {
    void cmdQuery;
    void cmdScope;
    cmdSel = 0;
  });

  function brandSwitchHref(target: BrandSlug): string {
    if (pageKind === 'catalog') return `${bp}${target}/catalog/${langSuffix}`;
    if (pageKind === 'formats') return `${bp}${target}/formats/${langSuffix}`;
    if (pageKind === 'ai-guide') return `${bp}${target}/ai-guide/${langSuffix}`;
    return `${bp}${target}/${langSuffix}`;
  }

  function unitUrl(slug: BrandSlug, id: string): string {
    return id === 'brand' ? `${bp}${slug}/${langSuffix}` : `${bp}${slug}/${id}/${langSuffix}`;
  }

  function dataUrl(slug: BrandSlug, rel: string): string {
    return `${bp}brands/${slug}/${rel.replace(/^\//, '')}`;
  }

  function onSuiteAppClick(e: MouseEvent, app: StudioAppEntry) {
    if (app.planned) {
      e.preventDefault();
      const msg = i18n.lang === 'en'
        ? `${app.name} is planned — coming next in Studio Hub`
        : i18n.lang === 'ko'
          ? `${app.name} — Studio Hub 다음 단계 예정`
          : `${app.name} — đang lên kế hoạch tích hợp vào Studio Hub`;
      i18n.showToast(msg);
    }
  }

  const termPath = $derived.by(() => {
    if (brandSlug === 'hub') return '~/kv/archive';
    if (pageKind === 'brand') return `~/kv/${brandSlug}/master`;
    if (pageKind === 'catalog') return `~/kv/${brandSlug}/catalog`;
    if (pageKind === 'formats') return `~/kv/${brandSlug}/formats`;
    if (pageKind === 'ai-guide') return `~/kv/${brandSlug}/ai-api`;
    return `~/kv/${brandSlug}/${activeId || 'unit'}`;
  });

  const searchPlaceholder = $derived.by(() => {
    if (brandSlug === 'hince') return i18n.t('search_placeholder_hince');
    if (brandSlug === 'bbia') return i18n.t('search_placeholder_bbia');
    return i18n.lang === 'en'
      ? 'find hince / BBIA line, collection, shade…'
      : i18n.lang === 'ko'
        ? 'find hince / BBIA 라인, 컬렉션, 컬러 코드…'
        : 'find hince / BBIA dòng SP, BST, mã màu…';
  });

  const cmdResults = $derived.by((): { brand: BrandSlug; res: SearchResult }[] => {
    const q = cmdQuery.trim();
    if (!q) return [];
    const targets: BrandSlug[] = (cmdScope === 'all' || brandSlug === 'hub')
      ? (['hince', 'bbia'] as BrandSlug[])
      : [brandSlug];
    return targets
      .map(slug => ({ brand: slug, res: findUnit(q, allIndexes[slug], slug) }))
      .filter(x => x.res.match !== null);
  });

  const sampleQueries = $derived.by(() => {
    if (activeBrand) return activeBrand.sampleQueries;
    return [...BRANDS.hince.sampleQueries.slice(0, 3), ...BRANDS.bbia.sampleQueries.slice(0, 3)];
  });

  const quickBaseCount = $derived(activeBrand ? 5 : BRAND_LIST.length);

  const cmdLinks = $derived.by((): string[] => {
    const q = cmdQuery.trim();
    if (!q) {
      const primary = activeBrand
        ? [
            `${bp}${activeBrand.slug}/${langSuffix}`,
            `${bp}${activeBrand.slug}/catalog/${langSuffix}`,
            `${bp}${activeBrand.slug}/formats/${langSuffix}`,
            `${bp}${activeBrand.slug}/ai-guide/${langSuffix}`,
            activeBrand.fontsReleaseUrl,
          ]
        : BRAND_LIST.map(b => `${bp}${b.slug}/${langSuffix}`);
      return [...primary, ...siblingSuiteApps.map(a => a.url)];
    }
    const urls: string[] = [];
    for (const { brand, res } of cmdResults) {
      if (res.match) {
        urls.push(`${unitUrl(brand, res.match.id)}${langSuffix ? '&' : '?'}q=${encodeURIComponent(q)}`);
      }
      for (const u of res.also_close) {
        urls.push(unitUrl(brand, u.id));
      }
    }
    return urls;
  });

  function onCmdKeydown(e: KeyboardEvent) {
    if (!cmdLinks.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      cmdSel = (cmdSel + 1) % cmdLinks.length;
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      cmdSel = (cmdSel - 1 + cmdLinks.length) % cmdLinks.length;
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = cmdLinks[cmdSel] || cmdLinks[0];
      if (target) {
        closeCmd();
        location.href = target;
      }
    }
  }

  function openCmd() {
    cmdOpen = true;
    cmdSel = 0;
    langOpen = false;
    setTimeout(() => cmdInputEl?.focus(), 10);
  }
  function closeCmd() { cmdOpen = false; }

  function onGlobalKeydown(e: KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (cmdOpen) closeCmd(); else openCmd();
      return;
    }
    if (e.key === '/' && !cmdOpen) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        e.preventDefault();
        openCmd();
      }
    }
    if (e.key === 'Escape') {
      if (cmdOpen) closeCmd();
      if (langOpen) langOpen = false;
    }
  }

  function onDocClick(e: MouseEvent) {
    if (langOpen && langWrapEl && !langWrapEl.contains(e.target as Node)) {
      langOpen = false;
    }
  }

  async function chooseLang(code: LangCode) {
    langOpen = false;
    await i18n.setLang(code, true);
  }

  const langItems: { code: LangCode; short: string; label: string }[] = [
    { code: 'vi', short: 'VI', label: 'Tiếng Việt' },
    { code: 'en', short: 'EN', label: 'English' },
    { code: 'ko', short: 'KR', label: '한국어' },
  ];
</script>

<svelte:window onkeydown={onGlobalKeydown} />
<svelte:document onclick={onDocClick} />

<header class="topbar ds-topbar">
  <div class="tb-left ds-tb-left">
    {#if brandSlug !== 'hub' && onToggleMenu}
      <button type="button" class="menu-btn" aria-label={i18n.t('menu_open')} onclick={onToggleMenu}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      </button>
    {/if}

    <!-- Unified STUDIO.DS 5-App Suite Switcher (matches BCPP Knowledge & Brand Image Studio) -->
    <nav class="ds-app-switch hide-sm" data-studio-switcher="kv" aria-label="Switch studio application">
      {#each suiteApps as app (app.id)}
        <a
          class="ds-app-btn"
          class:is-active={app.id === 'kv'}
          href={app.url}
          data-app-id={app.id}
          data-planned={app.planned ? 'true' : undefined}
          aria-current={app.id === 'kv' ? 'page' : undefined}
          aria-label={app.name}
          title={app.planned ? `${app.name} (planned)` : app.name}
          onclick={(e) => onSuiteAppClick(e, app)}
        >
          {app.label}
        </a>
      {/each}
    </nav>

    <!-- Official Brand Logo Switcher Toggle (hince | BBIA) -->
    <nav class="brand-switch" aria-label="Switch brand">
      {#each BRAND_LIST as b (b.slug)}
        {@const isAct = brandSlug === b.slug}
        <a
          class="bs-brand"
          class:bs-hince={b.slug === 'hince'}
          class:bs-bbia={b.slug === 'bbia'}
          class:is-active={isAct}
          href={brandSwitchHref(b.slug)}
          data-brand-switch={b.slug}
          aria-label={`Switch to ${b.name}`}
          aria-current={isAct ? 'page' : undefined}
          title={b.name}
        >
          <img
            src={dataUrl(b.slug, (isAct || studio.theme === 'dark') ? b.logoWhiteSvg : b.logoSvg)}
            alt={b.name}
          />
        </a>
      {/each}
    </nav>

    <!-- Live Terminal Path Indicator (matches $ ~/bcpp/... & $ ~/studio/...) -->
    <div class="tb-path" title={termPath}>
      <span class="tb-path-prompt">$</span>
      <span class="tb-path-cur">{termPath}</span>
    </div>
  </div>

  <!-- Prompt Command Search Bar (exact 34px STUDIO.DS height) -->
  <div class="tb-search">
    <button type="button" class="tb-search-btn" onclick={openCmd} aria-label="Search guidelines">
      <span class="tb-search-prompt">&gt;_</span>
      <span class="tb-search-txt">{searchPlaceholder}</span>
      <span class="tb-kbd">⌘K</span>
    </button>
  </div>

  <!-- Right Console Controls — EXACT STUDIO.DS ORDER: links | Theme (☾/☀) → Lang (🌐 VI ▾) → Download (↓ kit.zip) -->
  <div class="tb-actions ds-tb-right">
    {#if activeBrand}
      <a class="tb-link hide-md" class:is-active={pageKind === 'catalog'} href={`${bp}${activeBrand.slug}/catalog/${langSuffix}`}>
        /catalog
      </a>
      <a class="tb-link hide-md" class:is-active={pageKind === 'formats'} href={`${bp}${activeBrand.slug}/formats/${langSuffix}`}>
        /formats
      </a>
      <a class="tb-link hide-md" class:is-active={pageKind === 'ai-guide'} href={`${bp}${activeBrand.slug}/ai-guide/${langSuffix}`}>
        /ai-api
      </a>
      <span class="tb-sep hide-md" aria-hidden="true"></span>
    {/if}

    <!-- Daylight Paper <-> Midnight Darkroom Toggle (syncs actsone_studio_theme across all apps) -->
    <button
      type="button"
      class="theme-btn"
      id="theme-toggle"
      aria-label="Toggle studio lighting (T)"
      title={studio.theme === 'dark' ? 'Switch to Daylight Paper (T)' : 'Switch to Midnight Darkroom (T)'}
      onclick={() => studio.toggleTheme()}
    >
      {studio.theme === 'dark' ? '☀' : '☾'}
    </button>

    <!-- Compact Language Mode Popover (syncs actsone_studio_lang across all apps) -->
    <div class="lang-wrap" bind:this={langWrapEl}>
      <button
        type="button"
        class="lang-trigger"
        id="lang-trigger"
        aria-haspopup="listbox"
        aria-expanded={langOpen}
        aria-label={i18n.t('lang_aria')}
        onclick={() => { langOpen = !langOpen; }}
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" />
          <path d="M2.5 12h19M12 2.5c2.7 2.8 4 6.1 4 9.5s-1.3 6.7-4 9.5c-2.7-2.8-4-6.1-4-9.5s1.3-6.7 4-9.5Z" />
        </svg>
        <span>{LANG_SHORT[i18n.lang]}</span>
        <svg class="lang-caret" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {#if langOpen}
        <div class="lang-menu" role="listbox" aria-label={i18n.t('lang_aria')}>
          {#each langItems as item (item.code)}
            <button
              type="button"
              role="option"
              aria-selected={i18n.lang === item.code}
              class="lang-opt"
              class:is-active={i18n.lang === item.code}
              data-lang-opt={item.code}
              onclick={() => chooseLang(item.code)}
            >
              <span class="lang-code">[{item.short}]</span>
              <span>{item.label}</span>
              {#if i18n.lang === item.code}
                <span class="lang-check">✓</span>
              {/if}
            </button>
          {/each}
        </div>
      {/if}
    </div>

    {#if activeBrand}
      <a class="tb-dl hide-sm" href={activeBrand.releaseUrl} target="_blank" rel="noopener">
        ↓ kit.zip
      </a>
    {/if}
  </div>
</header>

<!-- Command Palette (⌘K) -->
{#if cmdOpen}
  <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
  <div class="cmd-overlay" role="dialog" aria-modal="true" onclick={(e) => { if (e.target === e.currentTarget) closeCmd(); }}>
    <div class="cmd-dialog">
      <div class="cmd-head">
        <span class="tb-search-prompt" style="font-size:14px;">&gt;_</span>
        <input
          bind:this={cmdInputEl}
          bind:value={cmdQuery}
          onkeydown={onCmdKeydown}
          class="cmd-input"
          type="search"
          placeholder={searchPlaceholder}
          autocomplete="off"
        />
        {#if brandSlug !== 'hub'}
          <div class="cmd-scope">
            <button type="button" class:is-active={cmdScope === 'current'} onclick={() => { cmdScope = 'current'; }}>
              {BRANDS[brandSlug].name}
            </button>
            <button type="button" class:is-active={cmdScope === 'all'} onclick={() => { cmdScope = 'all'; }}>
              ALL
            </button>
          </div>
        {/if}
        <button type="button" class="btn btn-sm" onclick={closeCmd}>ESC</button>
      </div>

      <div class="cmd-body">
        {#if !cmdQuery.trim()}
          <div class="cmd-group-lbl">// {i18n.t('sr_suggest')}</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px;">
            {#each sampleQueries as sq}
              <button type="button" class="pill-btn" onclick={() => { cmdQuery = sq; }}>{sq}</button>
            {/each}
          </div>

          <div class="cmd-group-lbl">// {i18n.t('sr_quick')}</div>
          {#if activeBrand}
            <a class="cmd-item" class:is-sel={cmdSel === 0} href={`${bp}${activeBrand.slug}/${langSuffix}`} onclick={closeCmd}>
              <span>~/kv/{activeBrand.slug}/master — {i18n.t('toc_brand_master')}</span>
              <span class="badge">BRAND</span>
            </a>
            <a class="cmd-item" class:is-sel={cmdSel === 1} href={`${bp}${activeBrand.slug}/catalog/${langSuffix}`} onclick={closeCmd}>
              <span>~/kv/{activeBrand.slug}/catalog — {i18n.t('toc_catalog')}</span>
              <span class="badge">{allIndexes[activeBrand.slug].units.length}</span>
            </a>
            <a class="cmd-item" class:is-sel={cmdSel === 2} href={`${bp}${activeBrand.slug}/formats/${langSuffix}`} onclick={closeCmd}>
              <span>~/kv/{activeBrand.slug}/formats — 8px Grid · 4 Cover Types · SNS Giveaway</span>
              <span class="badge">8PX</span>
            </a>
            <a class="cmd-item" class:is-sel={cmdSel === 3} href={`${bp}${activeBrand.slug}/ai-guide/${langSuffix}`} onclick={closeCmd}>
              <span>~/kv/{activeBrand.slug}/ai-api — {i18n.t('toc_ai_guide')}</span>
              <span class="badge">API</span>
            </a>
            <a class="cmd-item" class:is-sel={cmdSel === 4} href={activeBrand.fontsReleaseUrl} target="_blank" rel="noopener" onclick={closeCmd}>
              <span>↓ {activeBrand.fontsZipName} — {activeBrand.name} Fonts Kit (.zip)</span>
              <span class="badge badge-accent">FONTS</span>
            </a>
          {:else}
            {#each BRAND_LIST as b, bi}
              <a class="cmd-item" class:is-sel={cmdSel === bi} href={`${bp}${b.slug}/${langSuffix}`} onclick={closeCmd}>
                <span>~/kv/{b.slug}/ — {b.name} ({b.subtitle[i18n.lang]})</span>
                <span class="badge">{allIndexes[b.slug].units.length + 1}</span>
              </a>
            {/each}
          {/if}

          {#if siblingSuiteApps.length}
            <div class="cmd-group-lbl">// STUDIO SUITE APPS</div>
            {#each siblingSuiteApps as app, si (app.id)}
              <a class="cmd-item" class:is-sel={cmdSel === quickBaseCount + si} href={app.url} onclick={closeCmd}>
                <span>{app.label} — {app.name}</span>
                <span class="badge">APP</span>
              </a>
            {/each}
          {/if}
        {:else if !cmdResults.length}
          <div style="padding:20px 6px;color:var(--ink-3);text-align:center;font-family:var(--mono);">
            {i18n.t('sr_empty')}
          </div>
        {:else}
          {#each cmdResults as { brand, res }, ri (brand)}
            {@const m = res.match!}
            {@const baseIdx = cmdResults.slice(0, ri).reduce((a, x) => a + 1 + x.res.also_close.length, 0)}
            <div class="cmd-group-lbl">// {BRANDS[brand].name} · {i18n.t('sr_best')}</div>
            <a class="cmd-best" class:is-sel={cmdSel === baseIdx} href={`${unitUrl(brand, m.id)}${langSuffix ? '&' : '?'}q=${encodeURIComponent(cmdQuery.trim())}`} onclick={closeCmd}>
              {#if m.preview}
                <img src={dataUrl(brand, m.preview)} alt={m.name} loading="lazy" />
              {/if}
              <div style="min-width:0;flex:1;">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <strong style="font-size:14.5px;">{m.name}</strong>
                  <span class="badge badge-accent">{m.kind === 'collection' ? i18n.t('kind_collection') : i18n.t('kind_line')}</span>
                  {#if cmdScope === 'all' || brandSlug === 'hub'}
                    <span class="badge">{BRANDS[brand].name}</span>
                  {/if}
                </div>
                {#if res.shades.length}
                  <div style="font-size:12px;color:var(--accent-deep);margin-top:4px;">
                    {i18n.t('sr_matched_shades')} {res.shades.map(s => `${s[0]} ${s[1]}`).join(', ')}
                  </div>
                {/if}
                <div style="font-family:var(--mono);font-size:11px;color:var(--ink-3);margin-top:4px;">
                  {res.read.join(' -> ')}
                </div>
              </div>
              <span class="btn btn-sm btn-primary">OPEN</span>
            </a>

            {#if res.also_close.length}
              <div class="cmd-group-lbl">// {BRANDS[brand].name} · {i18n.t('sr_also')}</div>
              {#each res.also_close as u, ui (u.id)}
                <a class="cmd-item" class:is-sel={cmdSel === baseIdx + 1 + ui} href={unitUrl(brand, u.id)} onclick={closeCmd}>
                  <span style="display:inline-flex;align-items:center;gap:8px;min-width:0;">
                    {#if u.kind === 'line'}
                      <span class="sb-icon sb-icon-sm" aria-hidden="true">
                        <img src={`${bp}icons/${brand}/${u.id}.webp`} alt="" loading="lazy" decoding="async" />
                      </span>
                    {:else if u.preview}
                      <span class="sb-icon sb-icon-sm is-cover" aria-hidden="true">
                        <img src={dataUrl(brand, u.preview)} alt="" loading="lazy" decoding="async" />
                      </span>
                    {/if}
                    <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">{u.name}</span>
                  </span>
                  <span class="badge">{u.kind === 'collection' ? i18n.t('kind_collection') : i18n.t('kind_line')}</span>
                </a>
              {/each}
            {/if}
          {/each}
        {/if}
      </div>

      <div class="cmd-foot">
        <span>{i18n.t('cmd_foot_keys')}</span>
        <span>actsone.production v1.0 · find 42/42</span>
      </div>
    </div>
  </div>
{/if}
