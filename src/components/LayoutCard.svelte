<script lang="ts">
  import { i18n, lightbox } from '../lib/lang.svelte';
  import { asArr, type LayoutItem, type ZoneItem } from '../lib/types';

  interface Props {
    layout: LayoutItem;
    index: number;
    unitDataBase: string; // e.g. /brands/hince/lines/raw_glow_gel_tint
  }

  let { layout, index, unitDataBase }: Props = $props();

  let showGrid = $state(true);
  let showZones = $state(true);
  let hoverIdx = $state<number | null>(null);

  const g = $derived(layout.grid || {
    id: layout.format || '4x5',
    canvas: [1080, 1350] as [number, number],
    baseline: 8,
    columns: 12,
    col_width: 60,
    gutter: 24,
    margin: { top: 48, right: 48, bottom: 48, left: 48 },
  });

  const W = $derived(g.canvas?.[0] || 1080);
  const H = $derived(g.canvas?.[1] || 1350);
  const zones = $derived(asArr(layout.zones));
  const rules = $derived(asArr(layout.rules));
  const refSrc = $derived(layout.ref ? `${unitDataBase}/${layout.ref.replace(/^\//, '')}` : '');

  const LAYER_STYLE: Record<number, { fill: string; stroke: string; text: string }> = {
    0: { fill: 'rgba(130,118,112,.14)', stroke: '#7C706A', text: '#574E4A' },
    1: { fill: 'rgba(199,144,82,.16)', stroke: '#B37B39', text: '#8C5B22' },
    2: { fill: 'rgba(163,109,106,.20)', stroke: '#9E5A56', text: '#7C3E3B' },
    3: { fill: 'rgba(46,111,158,.18)', stroke: '#2B6896', text: '#1C4B6E' },
    4: { fill: 'rgba(216,67,79,.19)', stroke: '#C83B47', text: '#9A232E' },
  };

  function zoneBox(z: ZoneItem): [number, number, number, number] {
    if (z.px && z.px.length === 4) return z.px;
    const x = Math.round((z.x ?? 0) * W);
    const y = Math.round((z.y ?? 0) * H);
    const w = Math.round((z.w ?? 0.2) * W);
    const h = Math.round((z.h ?? 0.1) * H);
    return [x, y, w, h];
  }

  const colRects = $derived.by(() => {
    const out: number[] = [];
    const cols = g.columns || 12;
    const cw = g.col_width || 60;
    const gt = g.gutter || 24;
    const ml = g.margin?.left || 48;
    for (let i = 0; i < cols; i++) {
      out.push(ml + i * (cw + gt));
    }
    return out;
  });

  function copyJson() {
    i18n.copy(
      JSON.stringify(layout, null, 2),
      i18n.t('toast_layout', { id: layout.id || `#${index + 1}` })
    );
  }
</script>

<article class="lay-card">
  <div class="lay-head">
    <div>
      <div class="lay-name">
        <span style="font-family:var(--mono);font-size:12px;color:var(--accent);margin-right:6px;">
          {String(index + 1).padStart(2, '0')}
        </span>
        {i18n.tx(layout.name || layout.id || `Layout ${index + 1}`)}
        {#if layout.format}
          <span class="badge badge-accent" style="margin-left:6px;">{layout.format}</span>
        {/if}
      </div>
      <div class="lay-meta">
        {@html i18n.t('grid_meta_fmt', {
          id: g.id || layout.format || '',
          W,
          H,
          cols: g.columns,
          cw: g.col_width,
          gt: g.gutter,
          mt: g.margin?.top ?? 48,
          mr: g.margin?.right ?? 48,
          mb: g.margin?.bottom ?? 48,
          ml: g.margin?.left ?? 48,
          bl: g.baseline ?? 8,
        })}
      </div>
    </div>

    <div class="lay-controls">
      <button type="button" class="pill-btn" class:is-active={showGrid} onclick={() => { showGrid = !showGrid; }}>
        {i18n.t('tgl_grid')}
      </button>
      <button type="button" class="pill-btn" class:is-active={showZones} onclick={() => { showZones = !showZones; }}>
        {i18n.t('tgl_zones')}
      </button>
      <button type="button" class="btn btn-sm" onclick={copyJson}>
        {i18n.t('btn_copy_layout')}
      </button>
    </div>
  </div>

  <div class="lay-stage" class:single={!refSrc}>
    <figure class="lay-fig">
      <figcaption class="lay-figcap">
        <span>{i18n.t('fig_wireframe')}</span>
        <span style="font-family:var(--mono);">{W}×{H}</span>
      </figcaption>
      <div class="lay-box">
        <svg class="lay-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={layout.name || 'Layout diagram'}>
          <rect x="0" y="0" width={W} height={H} fill="#FFFFFF" />

          {#if showGrid}
            {#each colRects as cx}
              <rect
                x={cx}
                y={g.margin?.top ?? 48}
                width={g.col_width}
                height={H - (g.margin?.top ?? 48) - (g.margin?.bottom ?? 48)}
                fill="rgba(218, 95, 110, 0.06)"
              />
            {/each}
            {#if g.safe_zone && g.safe_zone.length === 4}
              <rect
                x={g.safe_zone[0]}
                y={g.safe_zone[1]}
                width={g.safe_zone[2] - g.safe_zone[0]}
                height={g.safe_zone[3] - g.safe_zone[1]}
                fill="none"
                stroke="#2E78B7"
                stroke-width={Math.max(2, Math.round(W / 420))}
                stroke-dasharray="14 10"
              />
            {/if}
            {#if g.keep_clear && g.keep_clear.length === 4}
              <rect
                x={g.keep_clear[0]}
                y={g.keep_clear[1]}
                width={g.keep_clear[2] - g.keep_clear[0]}
                height={g.keep_clear[3] - g.keep_clear[1]}
                fill="rgba(210,55,65,.12)"
                stroke="#C83B47"
                stroke-width="2"
                stroke-dasharray="8 6"
              />
            {/if}
          {/if}

          {#if showZones}
            {#each zones as z, zi}
              {@const [zx, zy, zw, zh] = zoneBox(z)}
              {@const lv = Math.min(4, Math.max(0, Number(z.layer ?? 2)))}
              {@const st = LAYER_STYLE[lv] || LAYER_STYLE[2]}
              {@const isHov = hoverIdx === zi}
              <!-- svelte-ignore a11y_no_static_element_interactions -->
              <g
                onmouseenter={() => { hoverIdx = zi; }}
                onmouseleave={() => { hoverIdx = null; }}
                style="cursor:pointer;"
              >
                <rect
                  x={zx}
                  y={zy}
                  width={Math.max(8, zw)}
                  height={Math.max(8, zh)}
                  fill={st.fill}
                  fill-opacity={isHov ? '0.92' : '1'}
                  stroke={st.stroke}
                  stroke-width={isHov ? Math.max(5, Math.round(W / 180)) : Math.max(2, Math.round(W / 420))}
                />
                <rect
                  x={zx + 4}
                  y={zy + 4}
                  width={Math.min(Math.max(90, String(z.name || '').length * (W / 54)), Math.max(40, zw - 8))}
                  height={Math.round(W / 28)}
                  fill={st.stroke}
                  fill-opacity="0.92"
                />
                <text
                  x={zx + 12}
                  y={zy + Math.round(W / 34)}
                  fill="#FFFFFF"
                  font-size={Math.round(W / 44)}
                  font-family="ui-monospace, monospace"
                  font-weight="700"
                >
                  L{lv} · {z.name}
                </text>
              </g>
            {/each}
          {/if}
        </svg>
      </div>
    </figure>

    {#if refSrc}
      <figure class="lay-fig">
        <figcaption class="lay-figcap">
          <span>{i18n.t('fig_ref')}</span>
          <span style="font-family:var(--mono);">{layout.ref}</span>
        </figcaption>
        <div class="lay-box">
          <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_noninteractive_element_interactions -->
          <img
            class="lay-ref-img"
            src={refSrc}
            alt={layout.name || 'Reference'}
            loading="lazy"
            onclick={() => lightbox.showSingle(refSrc, `${i18n.tx(layout.name || layout.id)} · ${layout.ref}`)}
          />
        </div>
      </figure>
    {/if}
  </div>

  <div class="lay-legend">
    {#each [0, 1, 2, 3, 4] as lv}
      <span class="lay-leg-item">
        <span class="lay-leg-dot" style:background={LAYER_STYLE[lv].stroke}></span>
        {i18n.t(`layer_${lv}`)}
      </span>
    {/each}
  </div>

  {#if rules.length}
    <div class="lay-rules">
      <ul>
        {#each rules as r}
          <li>{i18n.tx(r)}</li>
        {/each}
      </ul>
    </div>
  {/if}

  {#if zones.length}
    <div style="padding:0 16px 16px;">
      <details class="kv-fold">
        <summary>{i18n.t('zone_table_sum', { n: zones.length })}</summary>
        <div class="table-wrap">
          <table class="kv-table">
            <thead>
              <tr>
                <th>{i18n.t('th_zone')}</th>
                <th>{i18n.t('th_layer')}</th>
                <th>{i18n.t('th_coords')}</th>
                <th>{i18n.t('th_snap')}</th>
                <th>{i18n.t('th_content')}</th>
              </tr>
            </thead>
            <tbody>
              {#each zones as z, zi}
                {@const [zx, zy, zw, zh] = zoneBox(z)}
                <tr
                  class:is-hover={hoverIdx === zi}
                  onmouseenter={() => { hoverIdx = zi; }}
                  onmouseleave={() => { hoverIdx = null; }}
                >
                  <td><strong>{z.name}</strong></td>
                  <td><code>L{z.layer ?? 2}</code></td>
                  <td style="font-family:var(--mono);white-space:nowrap;">{zx}, {zy} · {zw}×{zh}</td>
                  <td style="font-family:var(--mono);">{z.grid_cols || '—'}</td>
                  <td>
                    {i18n.tx(z.content || '')}
                    {#if z.layer_note}
                      <div style="font-size:11.5px;color:var(--ink-3);margin-top:2px;">{i18n.tx(z.layer_note)}</div>
                    {/if}
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  {/if}
</article>
