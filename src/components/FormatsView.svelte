<script lang="ts">
  import { BRANDS } from '../lib/brands';
  import { i18n, lightbox } from '../lib/lang.svelte';
  import type { BrandSlug, FormatsSpec, TemplateItem } from '../lib/types';

  interface Props {
    brandSlug: BrandSlug;
    fmt: FormatsSpec;
    brandTemplates: TemplateItem[];
    basePath: string;
  }

  let { brandSlug, fmt, brandTemplates, basePath }: Props = $props();

  const bp = $derived(basePath.replace(/\/?$/, '/'));
  const brand = $derived(BRANDS[brandSlug]);
  const langSuffix = $derived(i18n.lang === 'vi' ? '' : `?lang=${i18n.lang}`);

  const gridOrder = ['1x1', '4x5', '3x4', '9x16', '16x9', 'detail'] as const;
  let showCoverSafe = $state(false);

  const coverTpls = $derived(brandTemplates.filter(t => t.id.startsWith('short_cover_')));
  const giveawayTpls = $derived(brandTemplates.filter(t => t.id.startsWith('giveaway_')));

  const usc = $derived(fmt.universal_short_cover);
  const gaw = $derived(fmt.giveaway_formats);

  const brandCoverRule = $derived.by(() => {
    if (!usc?.brand_rules) return '';
    return brandSlug === 'hince' ? (usc.brand_rules.hince || '') : (usc.brand_rules.BBIA || '');
  });

  const brandArchetypes = $derived.by(() => {
    const map = usc?.archetypes;
    if (!map) return [];
    return (brandSlug === 'hince' ? map.hince : map.BBIA) || [];
  });

  function archetypeMeta(id: string) {
    return brandArchetypes.find(a => a.id === id);
  }

  function dataUrl(rel: string): string {
    return `${bp}brands/${brandSlug}/${rel.replace(/^\//, '')}`;
  }

  function brandUnitUrl(rel: string): string {
    return dataUrl(`brand/${rel.replace(/^\//, '')}`);
  }

  function tplPreview(t: TemplateItem): string {
    return brandUnitUrl(t.html.replace(/\.html$/i, '.webp'));
  }

  async function copyHtml(t: TemplateItem) {
    try {
      const r = await fetch(brandUnitUrl(t.html));
      if (!r.ok) throw new Error('HTTP ' + r.status);
      i18n.copy(await r.text(), i18n.t('toast_html'));
    } catch {
      i18n.showToast(i18n.t('toast_html_err'));
    }
  }

  const L = $derived(i18n.lang === 'en' ? {
    c2_t: 'Universal 1-Size Cover Thumbnail · 4 Official IG Archetypes (1080×1920)',
    c2_s: 'One 9:16 master size fits TikTok Feed, Instagram Reels, 3:4 Profile Grid, and 1:1 crop. Choose 1 of 4 brand-authentic cover archetypes verified against official Instagram feeds.',
    c2_brand: `${brand.name} Official Instagram Direction`,
    c2_z1: 'Full 9:16 Canvas (1080×1920): Photography bleeds edge-to-edge; top & bottom 240 px carry zero text.',
    c2_z2: '3:4 Profile Grid (y 240–1680): Identical crop on TikTok & Instagram profiles — model face & hero product stay inside.',
    c2_z3: 'Universal Title & Logo Safe Box (x 120–888, y 424–1248): Zero clipping in 1:1 crop and zero TikTok/Reels UI overlap.',
    c2_arch_h: `4 Official ${brand.name} Cover Archetypes (Ready-to-Use HTML)`,
    c3_t: 'Visual-First SNS Giveaway Templates (Feed 3:4 & Story 9:16)',
    c3_s: 'Designed as authentic Instagram/Facebook/TikTok SNS posts — NOT website cards. Hero visual fills 75–90%; all participation rules live in the post caption.',
    c3_ann: 'SNS Announcement Principle (Max 3 Anchors on Image)',
    c3_win: 'SNS Winner Principle (Airy & Cohesive)',
  } : i18n.lang === 'ko' ? {
    c2_t: '틱톡 & 인스타 공용 1-사이즈 커버 · 공식 IG 4가지 유형 (1080×1920)',
    c2_s: '단 하나의 9:16 규격으로 틱톡·릴스·3:4 프로필 그리드·1:1까지 완벽 대응합니다. 공식 인스타그램 실측 기반 4종 커버 유형 중 영상 목적에 맞게 선택하세요.',
    c2_brand: `${brand.name} 공식 인스타그램 기준`,
    c2_z1: '전체 9:16 캔버스 (1080×1920): 이미지 풀블리드; 상·하단 240px 텍스트 배치 금지.',
    c2_z2: '3:4 프로필 그리드 (y 240–1680): 틱톡·인스타 프로필 공통 노출 영역 — 얼굴과 핵심 제품 배치.',
    c2_z3: '공용 타이틀 안전 박스 (x 120–888, y 424–1248): 1:1 코어 및 전 플랫폼 UI 안전 영역 교집합.',
    c2_arch_h: `${brand.name} 공식 커버 썸네일 4종 (실사용 HTML)`,
    c3_t: 'SNS 비주얼 중심 기브어웨이 템플릿 (피드 3:4 & 스토리 9:16)',
    c3_s: '웹사이트/상세페이지가 아닌 SNS 포스트 기준: 이미지가 75~90%를 차지하고, 참여 규칙 3단계는 모두 본문 캡션에 작성합니다.',
    c3_ann: 'SNS 이벤트 공지 원칙 (이미지 위 텍스트 앵커 최대 3개)',
    c3_win: 'SNS 당첨자 발표 원칙 (여유로운 레이아웃)',
  } : {
    c2_t: '1 Size Thumbnail Cover TikTok & IG · 4 Dạng Bìa Chuẩn Official (1080×1920)',
    c2_s: 'Xuất đúng 1 khổ 9:16 dùng chung TikTok, Instagram Reels, lưới 3:4 và cắt 1:1. Chọn linh hoạt 1 trong 4 dạng bìa khảo sát trực tiếp từ Instagram official của hãng.',
    c2_brand: `Quy chuẩn từ Instagram official ${brand.name}`,
    c2_z1: 'Toàn khung 9:16 (1080×1920): Ảnh nền tràn viền; dải trên & dưới 240 px tuyệt đối không đặt chữ.',
    c2_z2: 'Khung lưới Profile 3:4 (y 240–1680): Khớp giống hệt nhau trên lưới TikTok & Instagram — đặt trọn mặt mẫu & sản phẩm.',
    c2_z3: 'Hộp an toàn Chữ & Logo (x 120–888, y 424–1248): Nằm gọn trong cả cắt 1:1 lẫn vùng tránh UI TikTok/Reels.',
    c2_arch_h: `4 Dạng Thumbnail Cover Chính Thức của ${brand.name} (HTML Sẵn Dùng)`,
    c3_t: 'Bộ Template Giveaway Chuẩn SNS (Visual-First · Không Phải Web/Detail Page)',
    c3_s: 'Thiết kế đúng bản chất bài đăng Instagram / Facebook / TikTok: hình ảnh sản phẩm chiếm 75–90%, chữ tối giản 2–3 điểm neo, toàn bộ thể lệ 3 bước đặt trong caption.',
    c3_ann: 'Nguyên tắc Bài Phát động Giveaway SNS',
    c3_win: 'Nguyên tắc Bài Công bố Kết quả SNS',
  });
</script>

<div class="sheet">
  {#if brandSlug === 'bbia'}
    <div class="bbia-tab">
      <img src={dataUrl(brand.logoWhiteSvg)} alt="BBIA" />
    </div>
  {/if}

  <div class="spec-rail">
    <div class="spec-rail-left">
      <span class="spec-kv">PATH: <b>~/kv/{brandSlug}/formats</b></span>
      <span class="spec-kv hide-sm">BASELINE: <b>8PX</b></span>
      <span class="spec-kv hide-sm">COVERS: <b>{coverTpls.length} TYPES</b></span>
      <span class="spec-kv hide-sm">GIVEAWAY: <b>{giveawayTpls.length} SNS</b></span>
    </div>
    <div class="spec-rail-right">
      <span class="spec-status"><span class="spec-dot" aria-hidden="true"></span> IG VERIFIED</span>
    </div>
  </div>

  <div class="sheet-inner">
    <nav class="crumb">
      <a href={`${bp}${langSuffix}`}>~</a>
      <span class="crumb-sep">/</span>
      <a href={`${bp}${brandSlug}/${langSuffix}`}>{brand.name}</a>
      <span class="crumb-sep">/</span>
      <span>formats</span>
    </nav>

    <div class="kicker">00 // {i18n.t('fmt_kicker')}</div>
    <h1 class="cover-title">
      {@html brandSlug === 'hince' ? i18n.t('fmt_title_hince') : i18n.t('fmt_title_bbia')}
    </h1>
    <p class="cover-lead">{@html i18n.t('fmt_lead', { brand: brand.name })}</p>

    <!-- CHAPTER 01: 6 STANDARD DESIGN GRIDS -->
    <section class="chapter">
      <div class="ch-head">
        <div class="ch-num">[01] // 8PX DESIGN GRIDS</div>
        <h2 class="ch-title">{i18n.t('fmt_ch1_t')}</h2>
        <p class="ch-sub">{i18n.t('fmt_ch1_s')}</p>
      </div>

      <div class="fmt-grid">
        {#each gridOrder as key}
          {@const g = fmt.design_grids?.[key]}
          {#if g}
            {@const [W, H] = g.canvas}
            {@const sc = Math.min(220 / W, 156 / H)}
            {@const sw = Math.round(W * sc)}
            {@const sh = Math.round(H * sc)}
            <article class="fmt-card">
              <div style="display:flex;justify-content:space-between;align-items:baseline;">
                <strong style="font-family:var(--mono);font-size:15px;">{key}</strong>
                <span style="font-family:var(--mono);font-size:12px;color:var(--ink-3);">{W}×{H} px</span>
              </div>

              <div class="fmt-svg-wrap">
                <svg width={sw} height={sh} viewBox={`0 0 ${W} ${H}`} style="border:1px solid var(--rule-strong);background:#fff;">
                  {#each Array.from({ length: g.columns }, (_, i) => i) as ci}
                    <rect
                      x={g.margin.left + ci * (g.col_width + g.gutter)}
                      y={g.margin.top}
                      width={g.col_width}
                      height={H - g.margin.top - g.margin.bottom}
                      fill="rgba(163, 109, 106, 0.16)"
                    />
                  {/each}
                  {#if g.safe_zone}
                    <rect
                      x={g.safe_zone[0]}
                      y={g.safe_zone[1]}
                      width={g.safe_zone[2] - g.safe_zone[0]}
                      height={g.safe_zone[3] - g.safe_zone[1]}
                      fill="none"
                      stroke="#2E78B7"
                      stroke-width={Math.max(5, Math.round(W / 180))}
                      stroke-dasharray="22 14"
                    />
                  {/if}
                  {#if g.keep_clear}
                    <rect
                      x={g.keep_clear[0]}
                      y={g.keep_clear[1]}
                      width={g.keep_clear[2] - g.keep_clear[0]}
                      height={g.keep_clear[3] - g.keep_clear[1]}
                      fill="rgba(210,55,65,.2)"
                      stroke="#C83B47"
                      stroke-width="6"
                    />
                  {/if}
                </svg>
              </div>

              <dl class="fmt-dl">
                <dt>{i18n.t('fmt_dt_cols')}</dt>
                <dd>{i18n.t('fmt_cols_val', { c: g.columns, w: g.col_width, g: g.gutter })}</dd>
                <dt>{i18n.t('fmt_dt_margin')}</dt>
                <dd>{g.margin.top} / {g.margin.right} / {g.margin.bottom} / {g.margin.left} px</dd>
                {#if g.formula}
                  <dt>{i18n.t('fmt_dt_formula')}</dt>
                  <dd style="font-family:var(--mono);font-size:11px;">{g.formula}</dd>
                {/if}
              </dl>
              {#if g.note}
                <div style="font-size:12px;color:var(--ink-3);line-height:1.48;">{i18n.txFmt(g.note)}</div>
              {/if}
            </article>
          {/if}
        {/each}
      </div>
    </section>

    <!-- CHAPTER 02: UNIVERSAL 1-SIZE TIKTOK & INSTAGRAM COVER (4 ARCHETYPES!) -->
    {#if usc}
      <section class="chapter" id="universal-cover">
        <div class="ch-head">
          <div class="ch-num">[02] // UNIVERSAL COVER · 4 ARCHETYPES</div>
          <h2 class="ch-title">{L.c2_t}</h2>
          <p class="ch-sub">{L.c2_s}</p>
        </div>

        <div class="universal-grid">
          <div class="fmt-card" style="padding:14px;">
            <div style="display:flex;justify-content:space-between;font-size:11.5px;font-family:var(--mono);color:var(--ink-3);">
              <span>1-SIZE MASTER</span>
              <span>1080×1920 (9:16)</span>
            </div>
            <svg viewBox="0 0 1080 1920" style="width:100%;height:auto;border:1px solid var(--rule-strong);background:#FAF6F5;">
              <rect x="0" y="0" width="1080" height="240" fill="rgba(180,170,166,.22)" />
              <rect x="0" y="1680" width="1080" height="240" fill="rgba(180,170,166,.22)" />
              <text x="540" y="132" text-anchor="middle" fill="#6E6460" font-size="34" font-family="ui-monospace,monospace">TOP BLEED · NO TEXT (0–240)</text>
              <text x="540" y="1812" text-anchor="middle" fill="#6E6460" font-size="34" font-family="ui-monospace,monospace">BOTTOM BLEED · NO TEXT (1680–1920)</text>
              <rect x="6" y="240" width="1068" height="1440" fill="rgba(46,120,183,.09)" stroke="#2E78B7" stroke-width="10" stroke-dasharray="28 16" />
              <text x="48" y="302" fill="#1F598A" font-size="36" font-weight="700" font-family="ui-monospace,monospace">3:4 PROFILE GRID · TIKTOK + IG (y 240–1680)</text>
              <rect x="16" y="424" width="1048" height="1072" fill="rgba(199,144,82,.08)" stroke="#B37B39" stroke-width="7" stroke-dasharray="16 12" />
              <text x="48" y="1460" fill="#8C5B22" font-size="32" font-weight="700" font-family="ui-monospace,monospace">1:1 SQUARE CORE (y 424–1496)</text>
              <rect x="888" y="840" width="192" height="840" fill="rgba(210,55,65,.12)" />
              <text x="984" y="1260" text-anchor="middle" fill="#A62D37" font-size="30" font-family="ui-monospace,monospace" transform="rotate(-90 984 1260)">TIKTOK / REELS UI</text>
              <rect x="120" y="424" width="768" height="824" fill="rgba(163,109,106,.22)" stroke={brand.accent} stroke-width="12" />
              <text x="504" y="790" text-anchor="middle" fill="#231815" font-size="44" font-weight="700" font-family="sans-serif">UNIVERSAL TITLE</text>
              <text x="504" y="854" text-anchor="middle" fill="#231815" font-size="44" font-weight="700" font-family="sans-serif">&amp; LOGO SAFE BOX</text>
              <text x="504" y="924" text-anchor="middle" fill="#4A3B3A" font-size="34" font-family="ui-monospace,monospace">x 120–888 · y 424–1248</text>
              <text x="504" y="974" text-anchor="middle" fill="#4A3B3A" font-size="30" font-family="ui-monospace,monospace">768×824 px (8px grid)</text>
            </svg>
          </div>

          <div>
            <div class="callout">
              <strong>{L.c2_brand}:</strong> {i18n.txFmt(brandCoverRule)}
            </div>

            <div class="zone-legend">
              <div class="zone-pill">
                <span class="zone-swatch" style="background:#B4AAA6;"></span>
                <span>{L.c2_z1}</span>
              </div>
              <div class="zone-pill">
                <span class="zone-swatch" style="background:#2E78B7;"></span>
                <span>{L.c2_z2}</span>
              </div>
              <div class="zone-pill">
                <span class="zone-swatch" style:background={brand.accent}></span>
                <span>{L.c2_z3}</span>
              </div>
            </div>
          </div>
        </div>

        {#if coverTpls.length}
          <div class="sec-head" style="margin-top:8px;">
            <span class="sec-kicker">{L.c2_arch_h}</span>
            <button
              type="button"
              class="pill-btn"
              class:is-active={showCoverSafe}
              id="toggle-cover-safe"
              onclick={() => { showCoverSafe = !showCoverSafe; }}
            >
              {showCoverSafe ? '✓ Safe Zone 3:4 / UI: ON' : '# Hiện Safe Zone 3:4 / UI'}
            </button>
          </div>
          <div class="tpl-grid is-four">
            {#each coverTpls as t, idxT (t.id)}
              {@const arch = archetypeMeta(t.id)}
              <article class="tpl-card">
                <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
                <div class="tpl-thumb is-tall" onclick={() => lightbox.showSingle(tplPreview(t), `${brand.name} · ${arch?.name || t.id}`)}>
                  <img src={tplPreview(t)} alt={arch?.name || t.id} loading="lazy" />
                  {#if showCoverSafe}
                    <svg class="tpl-safe-svg" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid meet">
                      <rect x="0" y="0" width="1080" height="240" fill="rgba(20,16,16,.36)" />
                      <rect x="0" y="1680" width="1080" height="240" fill="rgba(20,16,16,.36)" />
                      <rect x="4" y="240" width="1072" height="1440" fill="none" stroke="#38BDF8" stroke-width="12" stroke-dasharray="28 16" />
                      <rect x="888" y="840" width="192" height="840" fill="rgba(239,68,68,.24)" />
                      <rect x="120" y="424" width="768" height="824" fill="none" stroke="#F43F5E" stroke-width="12" />
                    </svg>
                  {/if}
                </div>
                <div class="tpl-body">
                  <div class="tpl-head">
                    <span class="badge badge-accent">0{idxT + 1}</span>
                    {#if arch?.ratio}<span class="badge">{arch.ratio}</span>{/if}
                  </div>
                  <div style="font-size:13.5px;font-weight:700;color:var(--ink);line-height:1.3;">
                    {arch?.name || t.id}
                  </div>
                  <div class="tpl-note">{i18n.tx(arch?.when || t.note || '')}</div>
                  <div class="tpl-actions">
                    <a class="btn btn-sm btn-primary" href={brandUnitUrl(t.html)} download>{i18n.t('btn_dl_html')}</a>
                    <button type="button" class="btn btn-sm" onclick={() => copyHtml(t)}>{i18n.t('btn_copy_code')}</button>
                    <a class="btn btn-sm" href={brandUnitUrl(t.html)} target="_blank" rel="noopener">{i18n.t('btn_open')}</a>
                  </div>
                </div>
              </article>
            {/each}
          </div>
        {/if}
      </section>
    {/if}

    <!-- CHAPTER 03: VISUAL-FIRST SNS GIVEAWAY SUITE -->
    {#if gaw}
      <section class="chapter" id="giveaway-suite">
        <div class="ch-head">
          <div class="ch-num">[03] // SNS GIVEAWAY · VISUAL-FIRST</div>
          <h2 class="ch-title">{L.c3_t}</h2>
          <p class="ch-sub">{L.c3_s}</p>
        </div>

        {#if gaw.sns_principle}
          <div class="callout">
            <strong>SNS Visual-First:</strong> {i18n.txFmt(gaw.sns_principle)}
          </div>
        {/if}

        <div class="dd-grid" style="margin-bottom:18px;">
          <div class="gs-col">
            <h4>FEED 3:4 ({gaw.feed_3x4.canvas.join('×')} PX) · {L.c3_ann}</h4>
            <p style="margin:0 0 10px;color:var(--ink-2);">{i18n.txFmt(gaw.feed_3x4.rule)}</p>
            <ul>
              {#each gaw.announcement_blocks as blk}
                <li>{i18n.txFmt(blk)}</li>
              {/each}
            </ul>
          </div>
          <div class="gs-col">
            <h4>STORY / REELS 9:16 ({gaw.story_9x16.canvas.join('×')} PX) · {L.c3_win}</h4>
            <p style="margin:0 0 10px;color:var(--ink-2);">{i18n.txFmt(gaw.story_9x16.rule)}</p>
            <ul>
              {#each gaw.winner_blocks as blk}
                <li>{i18n.txFmt(blk)}</li>
              {/each}
            </ul>
          </div>
        </div>

        {#if giveawayTpls.length}
          <div class="tpl-grid is-four">
            {#each giveawayTpls as t (t.id)}
              <article class="tpl-card">
                <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
                <div class="tpl-thumb" onclick={() => lightbox.showSingle(tplPreview(t), `${brand.name} · ${t.id}`)}>
                  <img src={tplPreview(t)} alt={t.id} loading="lazy" />
                </div>
                <div class="tpl-body">
                  <div class="tpl-head">
                    <span class="tpl-id">{t.id}</span>
                    <span class="badge badge-accent">{t.format || ''}</span>
                  </div>
                  {#if t.note}
                    <div class="tpl-note">{i18n.tx(t.note)}</div>
                  {/if}
                  <div class="tpl-actions">
                    <a class="btn btn-sm btn-primary" href={brandUnitUrl(t.html)} download>{i18n.t('btn_dl_html')}</a>
                    <button type="button" class="btn btn-sm" onclick={() => copyHtml(t)}>{i18n.t('btn_copy_code')}</button>
                    <a class="btn btn-sm" href={brandUnitUrl(t.html)} target="_blank" rel="noopener">{i18n.t('btn_open')}</a>
                  </div>
                </div>
              </article>
            {/each}
          </div>
        {/if}
      </section>
    {/if}

    <!-- CHAPTER 04: 9:16 SAFE ZONES -->
    {#if fmt.safe_zones_9x16}
      <section class="chapter">
        <div class="ch-head">
          <div class="ch-num">[04] // 9:16 SAFE ZONES</div>
          <h2 class="ch-title">{i18n.t('fmt_ch2_t')}</h2>
          <p class="ch-sub">{i18n.t('fmt_ch2_s')}</p>
        </div>

        <div class="table-wrap">
          <table class="kv-table">
            <thead>
              <tr>
                <th>{i18n.t('th_platform')}</th>
                <th>{i18n.t('th_top')}</th>
                <th>{i18n.t('th_bottom')}</th>
                <th>{i18n.t('th_left')}</th>
                <th>{i18n.t('th_right')}</th>
                <th>{i18n.t('th_note')}</th>
              </tr>
            </thead>
            <tbody>
              {#each Object.entries(fmt.safe_zones_9x16) as [k, v]}
                <tr>
                  <td><strong>{k}</strong></td>
                  <td style="font-family:var(--mono);">{v.top ?? '—'} px</td>
                  <td style="font-family:var(--mono);">{v.bottom ?? '—'} px</td>
                  <td style="font-family:var(--mono);">{v.left ?? '—'} px</td>
                  <td style="font-family:var(--mono);">{v.right ?? '—'} px</td>
                  <td>{i18n.txFmt(v.rule || v.confidence || '')}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </section>
    {/if}

    <!-- CHAPTER 05: E-COMMERCE & YOUTUBE 16:9 -->
    {#if fmt.ecommerce_main_1x1}
      <section class="chapter">
        <div class="ch-head">
          <div class="ch-num">[05] // E-COMMERCE &amp; YOUTUBE 16:9</div>
          <h2 class="ch-title">{i18n.t('fmt_ch3_t')}</h2>
          <p class="ch-sub">{i18n.t('fmt_ch3_s')}</p>
        </div>

        <div class="table-wrap" style="margin-bottom:14px;">
          <table class="kv-table">
            <thead>
              <tr>
                <th>{i18n.t('th_channel')}</th>
                <th>{i18n.t('th_spec')}</th>
                <th>{i18n.t('th_status')}</th>
              </tr>
            </thead>
            <tbody>
              {#each Object.entries(fmt.ecommerce_main_1x1) as [k, v]}
                <tr>
                  <td><strong style="text-transform:uppercase;">{k}</strong></td>
                  <td>
                    {#if v.rule}
                      {i18n.txFmt(String(v.rule))}
                    {:else}
                      min {Array.isArray(v.min) ? v.min.join('×') : ''} · product ≥ {Math.round(Number(v.product_share || 0) * 100)}% · {i18n.txFmt(String(v.background || ''))} · {i18n.txFmt(String(v.text || ''))}
                    {/if}
                  </td>
                  <td><span class="badge">{i18n.txFmt(String(v.confidence || ''))}</span></td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>

        {#if fmt.grid_crops?.rule}
          <div class="callout">
            <strong>{i18n.t('fmt_grid_3x4')}</strong> {i18n.txFmt(fmt.grid_crops.rule)}
          </div>
        {/if}
        {#if fmt.youtube_thumbnail_16x9?.rule}
          <div class="callout">
            <strong>{i18n.t('fmt_yt_16x9')}</strong> {i18n.txFmt(fmt.youtube_thumbnail_16x9.rule)}
          </div>
        {/if}
      </section>
    {/if}
  </div>
</div>
