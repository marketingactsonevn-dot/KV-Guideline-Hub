<script lang="ts">
  import { onMount } from 'svelte';
  import { BRANDS, BRAND_LIST } from '../lib/brands';
  import { findUnit } from '../lib/find';
  import { i18n, studio } from '../lib/lang.svelte';
  import type { BrandIndex, BrandSlug, SearchResult, UIDict } from '../lib/types';
  import { getStudioApps, type StudioAppEntry } from '../vendor/studio-ds/shell.js';
  import ConsoleDrawer from './ConsoleDrawer.svelte';
  import Lightbox from './Lightbox.svelte';
  import Toast from './Toast.svelte';
  import TopBar from './TopBar.svelte';

  interface Props {
    basePath: string;
    uiDict: UIDict;
    allIndexes: Record<BrandSlug, BrandIndex>;
    brandSamples: Record<BrandSlug, string[]>;
  }

  let { basePath, uiDict, allIndexes, brandSamples }: Props = $props();

  i18n.init({ brand: 'hince', unitId: null, basePath, uiDict });

  let clientReady = $state(false);
  onMount(() => {
    studio.initTheme();
    clientReady = true;
  });

  const bp = $derived(basePath.replace(/\/?$/, '/'));
  const langSuffix = $derived(i18n.lang === 'vi' ? '' : `?lang=${i18n.lang}`);
  const envHubUrl = ((import.meta.env.PUBLIC_STUDIO_HUB_URL as string | undefined) || '').trim();

  const suiteApps = $derived.by((): StudioAppEntry[] => {
    void clientReady;
    return getStudioApps({ activeId: 'kv', homeUrl: `${bp}${langSuffix}`, hubUrl: envHubUrl });
  });

  let liveQ = $state('');

  const liveMatches = $derived.by((): { brand: BrandSlug; res: SearchResult }[] => {
    const q = liveQ.trim();
    if (!q) return [];
    return (['hince', 'bbia'] as BrandSlug[])
      .map(slug => ({ brand: slug, res: findUnit(q, allIndexes[slug], slug) }))
      .filter(x => x.res.match !== null);
  });

  const totalUnits = $derived(
    BRAND_LIST.reduce((acc, b) => acc + allIndexes[b.slug].units.length + 1, 0)
  );

  const brandSwatches: Record<BrandSlug, string[]> = {
    hince: ['#A36D6A', '#CFC7C0', '#E3D3D2', '#5E4E4E', '#2B2121'],
    bbia: ['#E44B55', '#EAA09C', '#D6C9CA', '#524846', '#231815'],
  };

  const quickQueries = ['chill voyage R037', 'over glaze 14', 'downy cheek 01'];

  const copy = $derived(i18n.lang === 'en' ? {
    kicker: 'KV.ARCHIVE // DESIGN SYSTEM & AI SPEC CONSOLE',
    title: 'Brand KV & Design Console',
    lead: 'Switch seamlessly between brand archives via the official logo header. Built for human art directors and zero-JS AI agents with 8 px grids, 4 official IG cover types, and visual-first SNS giveaways.',
    promptPh: 'line, collection, or shade code…',
    enter: 'enter studio',
    ai_kicker: 'AI AGENT PROTOCOL // STRICT PER-BRAND ISOLATION',
    ai_desc: 'Agents resolve target brand via /brands.json or /llms.txt, then load ONLY that brand subtree (/brands/hince/ or /brands/bbia/) — zero cross-brand leakage.',
  } : i18n.lang === 'ko' ? {
    kicker: 'KV.ARCHIVE // 멀티 브랜드 디자인 & AI 스펙 콘솔',
    title: '브랜드 KV & 디자인 콘솔',
    lead: '상단 공식 로고 토글로 브랜드를 즉시 전환합니다. 8px 그리드, 공식 IG 기반 4종 커버, SNS 비주얼 기브어웨이, 브랜드별 격리 AI 엔드포인트를 한 콘솔에 담았습니다.',
    promptPh: '라인, 컬렉션, 컬러 코드 검색…',
    enter: '가이드 열기',
    ai_kicker: 'AI 에이전트 프로토콜 // 브랜드별 엄격한 컨텍스트 격리',
    ai_desc: 'AI 에이전트는 /brands.json 또는 /llms.txt에서 대상 브랜드를 선택한 뒤 해당 하위 경로만 참조합니다.',
  } : {
    kicker: 'KV.ARCHIVE // HỆ THỐNG NHẬN DIỆN & SPEC CONSOLE ĐA THƯƠNG HIỆU',
    title: 'Brand KV & Design Console',
    lead: 'Chuyển đổi tức thì giữa các thương hiệu ngay bằng logo trên header. Thiết kế song song cho Art Director và AI Agent: hệ lưới 8 px, 4 dạng Thumbnail IG/TikTok 1-size, Giveaway SNS ưu tiên hình ảnh và chế độ sáng/tối Daylight ↔ Midnight.',
    promptPh: 'tìm dòng SP, bộ sưu tập hoặc mã màu…',
    enter: 'mở sổ tay',
    ai_kicker: 'GIAO THỨC AI AGENT // CÔ LẬP NGỮ CẢNH THEO TỪNG BRAND',
    ai_desc: 'AI Agent đọc /brands.json hoặc /llms.txt rồi đi thẳng vào cây dữ liệu riêng của từng thương hiệu (/brands/hince/ hoặc /brands/bbia/) — không bao giờ trộn nhầm màu, font hay đồ họa.',
  });

  function dataUrl(slug: BrandSlug, rel: string): string {
    return `${bp}brands/${slug}/${rel.replace(/^\//, '')}`;
  }

  function unitHref(slug: BrandSlug, id: string): string {
    return `${bp}${slug}/${id}/${langSuffix}${liveQ.trim() ? `${langSuffix ? '&' : '?'}q=${encodeURIComponent(liveQ.trim())}` : ''}`;
  }

  function copyCurl() {
    const url = typeof location !== 'undefined' ? `${location.origin}${bp}brands.json` : '/brands.json';
    i18n.copy(`curl -s ${url}`, 'Copied curl /brands.json');
  }

  function onSuiteClick(e: MouseEvent, app: StudioAppEntry) {
    if (app.planned) {
      e.preventDefault();
      i18n.showToast(`${app.name} — planned`);
    }
  }
</script>

<TopBar brandSlug="hub" pageKind="hub" activeId="archive" {basePath} {allIndexes} />

<!-- Mobile Studio Suite Strip for Hub Landing (visible <= 720px) -->
<div class="hub-mobile-suite">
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

<main class="hub-main">
  <!-- Asymmetric Studio Console Masthead -->
  <section class="hub-masthead">
    <div class="hub-mast-grid">
      <div class="hub-mast-left">
        <div class="kicker">{copy.kicker}</div>
        <h1 class="hub-hero-title">{copy.title}<span class="term-cursor" aria-hidden="true"></span></h1>
        <p class="hub-hero-lead">{copy.lead}</p>

        <!-- Live Interactive Find Prompt -->
        <div class="hub-prompt-box">
          <span class="hub-prompt-prefix">kv@archive:~$ find</span>
          <input
            bind:value={liveQ}
            class="hub-prompt-input"
            type="search"
            placeholder={copy.promptPh}
            autocomplete="off"
          />
          {#if liveQ}
            <button type="button" class="btn btn-sm" onclick={() => { liveQ = ''; }}>clear</button>
          {/if}
        </div>

        <div class="hub-quick-cmds">
          {#each quickQueries as qq}
            <button type="button" class="pill-btn" class:is-active={liveQ === qq} onclick={() => { liveQ = qq; }}>
              $ {qq}
            </button>
          {/each}
          <button type="button" class="pill-btn" onclick={() => studio.toggleConsole()}>
            &gt;_ console (`)
          </button>
        </div>

        {#if liveMatches.length}
          <div class="hub-prompt-res">
            {#each liveMatches as { brand, res } (brand)}
              {@const m = res.match!}
              <a class="cmd-best" style="margin-bottom:0;" href={unitHref(brand, m.id)}>
                {#if m.preview}
                  <img src={dataUrl(brand, m.preview)} alt={m.name} />
                {/if}
                <div style="min-width:0;flex:1;">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <strong>{m.name}</strong>
                    <span class="badge badge-accent">{BRANDS[brand].name}</span>
                  </div>
                  {#if res.shades.length}
                    <div style="font-size:12px;color:var(--accent-deep);margin-top:3px;">
                      {res.shades.map(s => `${s[0]} ${s[1]}`).join(', ')}
                    </div>
                  {/if}
                  <div style="font-family:var(--mono);font-size:11px;color:var(--ink-3);margin-top:4px;">
                    {res.read.join(' -> ')}
                  </div>
                </div>
              </a>
            {/each}
          </div>
        {/if}
      </div>

      <!-- Right System Telemetry Matrix -->
      <div class="hub-mast-right">
        <div style="display:flex;align-items:center;justify-content:space-between;font-family:var(--mono);font-size:11px;color:var(--ink-3);">
          <span style="display:inline-flex;align-items:center;gap:7px;"><span class="live-dot"></span> SYSTEM TELEMETRY</span>
          <span>actsone.production v1.0</span>
        </div>

        <div class="hub-spec-matrix">
          <div class="hub-spec-cell">
            <div class="hub-spec-k">BRANDS</div>
            <div class="hub-spec-v">0{BRAND_LIST.length}</div>
          </div>
          <div class="hub-spec-cell">
            <div class="hub-spec-k">DOSSIERS</div>
            <div class="hub-spec-v">{totalUnits}</div>
          </div>
          <div class="hub-spec-cell">
            <div class="hub-spec-k">IG COVERS</div>
            <div class="hub-spec-v">08 TYPES</div>
          </div>
          <div class="hub-spec-cell">
            <div class="hub-spec-k">SNS GIVEAWAY</div>
            <div class="hub-spec-v">08 POSTS</div>
          </div>
          <div class="hub-spec-cell">
            <div class="hub-spec-k">SEARCH PARITY</div>
            <div class="hub-spec-v">42 / 42</div>
          </div>
          <div class="hub-spec-cell">
            <div class="hub-spec-k">LANGUAGES</div>
            <div class="hub-spec-v">VI · EN · KR</div>
          </div>
        </div>

        <div class="hub-curl-box">
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">$ curl /brands.json</span>
          <button type="button" class="hub-curl-btn" onclick={copyCurl}>COPY</button>
        </div>
      </div>
    </div>
  </section>

  <!-- Dual Brand Archive Showcases with 4-Frame Editorial Filmstrips -->
  <section class="hub-brand-grid">
    {#each BRAND_LIST as b (b.slug)}
      {@const idx = allIndexes[b.slug]}
      {@const lineCnt = idx.units.filter(u => u.kind === 'line').length}
      {@const colCnt = idx.units.filter(u => u.kind === 'collection').length}
      {@const thumbs = brandSamples[b.slug] || []}
      <article class="hub-brand-card" class:is-hince={b.slug === 'hince'} class:is-bbia={b.slug === 'bbia'}>
        <div class="hub-brand-top">
          <img src={dataUrl(b.slug, studio.theme === 'dark' ? b.logoWhiteSvg : b.logoSvg)} alt={b.name} />
          <span class="badge badge-accent">~/kv/{b.slug} [{lineCnt + colCnt + 1}]</span>
        </div>

        {#if thumbs.length}
          <a class="hub-brand-thumbs" href={`${bp}${b.slug}/${langSuffix}`}>
            {#each thumbs as th}
              <img src={dataUrl(b.slug, th)} alt={b.name} loading="lazy" />
            {/each}
          </a>
        {/if}

        <!-- Live Clickable Signature Palette Barcode -->
        <div class="hub-swatch-strip" title="Click any signature color to copy HEX">
          {#each brandSwatches[b.slug] as hex}
            <button type="button" style:background={hex} aria-label={`Copy ${hex}`} onclick={() => i18n.copy(hex)}></button>
          {/each}
        </div>

        <div class="hub-brand-body">
          <div>
            <div style="font-family:var(--mono);font-size:11.2px;font-weight:700;color:{b.accent};">
              {b.subtitle[i18n.lang]}
            </div>
            <div class="hub-brand-tagline">{b.quote}</div>
          </div>

          <div class="metrics-inline" style="margin:2px 0 4px;">
            <span><b>{lineCnt}</b> lines</span>
            <span class="m-sep">/</span>
            <span><b>{colCnt}</b> collections</span>
            <span class="m-sep">/</span>
            <span><b>04</b> covers</span>
            <span class="m-sep">/</span>
            <span><b>04</b> giveaway</span>
          </div>

          <div class="hub-brand-actions">
            <a class="btn btn-primary" href={`${bp}${b.slug}/${langSuffix}`}>
              $ {copy.enter}
            </a>
            <a class="btn" href={`${bp}${b.slug}/catalog/${langSuffix}`}>/catalog</a>
            <a class="btn" href={`${bp}${b.slug}/formats/${langSuffix}`}>/formats</a>
            <a class="btn" href={`${bp}${b.slug}/ai-guide/${langSuffix}`}>/ai-api</a>
            <a class="btn" href={b.fontsReleaseUrl} target="_blank" rel="noopener">↓ fonts.zip</a>
          </div>
        </div>
      </article>
    {/each}
  </section>

  <!-- Isolated AI Endpoints Strip -->
  <section class="sheet" style="max-width:100%;">
    <div class="spec-rail">
      <div class="spec-rail-left">
        <span class="spec-kv">MODE: <b>ZERO-JS STATIC</b></span>
        <span class="spec-kv hide-sm">ISOLATION: <b>STRICT PER-BRAND</b></span>
      </div>
      <div class="spec-rail-right">
        <span class="spec-status"><span class="spec-dot" aria-hidden="true"></span> AI READY</span>
      </div>
    </div>
    <div class="sheet-inner" style="padding:22px 28px;">
      <div class="kicker">{copy.ai_kicker}</div>
      <p style="margin:6px 0 14px;color:var(--ink-2);font-size:13.5px;">{copy.ai_desc}</p>
      <div class="ep-grid" style="margin-bottom:0;">
        <a class="ep-card" href={`${bp}brands.json`} target="_blank" rel="noopener">
          <span class="ep-path">/brands.json</span>
          <span class="ep-desc">Multi-brand discovery manifest JSON with isolated endpoints &amp; kits</span>
        </a>
        <a class="ep-card" href={`${bp}llms.txt`} target="_blank" rel="noopener">
          <span class="ep-path">/llms.txt</span>
          <span class="ep-desc">Root llmstxt.org directory for AI Agents</span>
        </a>
        {#each BRAND_LIST as b}
          <a class="ep-card" href={dataUrl(b.slug, 'llms.txt')} target="_blank" rel="noopener">
            <span class="ep-path">/brands/{b.slug}/llms.txt</span>
            <span class="ep-desc">{b.name} isolated AI index &amp; shade lookup (<code>agents.json</code>)</span>
          </a>
        {/each}
      </div>
    </div>
  </section>
</main>

<ConsoleDrawer
  brandSlug="hub"
  pageKind="hub"
  activeId="archive"
  {basePath}
  {allIndexes}
/>
<Lightbox />
<Toast />
