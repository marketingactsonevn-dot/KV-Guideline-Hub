<script lang="ts">
  import { BRANDS } from '../lib/brands';
  import { buildAIDesignBrief, buildCSSTokens } from '../lib/brief';
  import { findUnit } from '../lib/find';
  import { i18n, LANG_SHORT, lightbox, studio } from '../lib/lang.svelte';
  import type { BrandIndex, BrandSlug, FormatsSpec, IndexUnit, LangCode, UnitDossier } from '../lib/types';
  import { getStudioApps } from '../vendor/studio-ds/shell.js';

  interface Props {
    brandSlug: BrandSlug | 'hub';
    pageKind: 'hub' | 'brand' | 'catalog' | 'formats' | 'ai-guide' | 'unit';
    activeId: string;
    basePath: string;
    allIndexes: Record<BrandSlug, BrandIndex>;
    fmt?: FormatsSpec;
    rec?: {
      base: string;
      md: string;
      jsonPath: string;
      meta?: IndexUnit;
      data: UnitDossier;
    };
    prevHref?: string | null;
    nextHref?: string | null;
    pagePos?: string;
  }

  let {
    brandSlug,
    pageKind,
    activeId,
    basePath,
    allIndexes,
    fmt,
    rec,
    prevHref = null,
    nextHref = null,
    pagePos = '',
  }: Props = $props();

  const bp = $derived(basePath.replace(/\/?$/, '/'));
  const langSuffix = $derived(i18n.lang === 'vi' ? '' : `?lang=${i18n.lang}`);
  const activeBrand = $derived(brandSlug === 'hub' ? null : BRANDS[brandSlug]);
  const envHubUrl = ((import.meta.env.PUBLIC_STUDIO_HUB_URL as string | undefined) || '').trim();

  interface LogEntry {
    cmd: string;
    lines: string[];
    swatches?: { hex: string; label: string }[];
    links?: { href: string; label: string }[];
  }

  let cmdInput = $state('');
  let inputEl = $state<HTMLInputElement | null>(null);
  let logEl = $state<HTMLDivElement | null>(null);
  let logs = $state<LogEntry[]>([
    {
      cmd: 'status',
      lines: [
        'KV.ARCHIVE Creative Studio Console · actsone.production v1.0 · ready.',
        'Commands: find <query> | palette | shades | brief [9x16|4x5|1x1|16x9] | tokens | switch <hince|bbia> | app <hub|bcpp|studio> | theme | lang <vi|en|ko> | clear',
      ],
    },
  ]);

  const termPath = $derived.by(() => {
    if (brandSlug === 'hub') return '~/kv/archive';
    if (pageKind === 'brand') return `~/kv/${brandSlug}/master`;
    if (pageKind === 'catalog') return `~/kv/${brandSlug}/catalog`;
    if (pageKind === 'formats') return `~/kv/${brandSlug}/formats`;
    if (pageKind === 'ai-guide') return `~/kv/${brandSlug}/ai-api`;
    return `~/kv/${brandSlug}/${activeId || 'unit'}`;
  });

  $effect(() => {
    if (studio.consoleOpen) {
      setTimeout(() => inputEl?.focus(), 20);
    }
  });

  function pushLog(entry: LogEntry) {
    logs = [...logs.slice(-14), entry];
    setTimeout(() => { if (logEl) logEl.scrollTop = logEl.scrollHeight; }, 10);
  }

  function runCommand(rawCmd?: string) {
    const raw = (rawCmd ?? cmdInput).trim();
    if (!raw) return;
    cmdInput = '';
    const parts = raw.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts.slice(1).join(' ').trim();

    if (cmd === 'clear' || cmd === 'cls') {
      logs = [];
      return;
    }

    if (cmd === 'help' || cmd === '?') {
      pushLog({
        cmd: raw,
        lines: [
          'find <query>              Search lines, collections & shade codes (1:1 find.py)',
          'palette                   Inspect & copy HEX swatches of active dossier',
          'shades                    List catalog shade lineup of active dossier',
          'brief [9x16|4x5|1x1|16x9] Copy AI Design Brief for active dossier',
          'tokens                    Copy CSS custom properties for active dossier',
          'switch <hince|bbia|kv>    Jump to brand portal or KV Archive root',
          'app <hub|bcpp|studio>     Jump to another app in the actsone.production suite',
          'theme                     Toggle Daylight Paper <-> Midnight Darkroom',
          'lang <vi|en|ko>           Switch active UI & dossier language',
        ],
      });
      return;
    }

    if (cmd === 'theme' || cmd === 'dark' || cmd === 'light') {
      if (cmd === 'dark') studio.setTheme('dark');
      else if (cmd === 'light') studio.setTheme('light');
      else studio.toggleTheme();
      pushLog({ cmd: raw, lines: [`Studio lighting -> ${studio.theme.toUpperCase()} (synced via actsone_studio_theme)`] });
      return;
    }

    if (cmd === 'lang') {
      const code = arg.toLowerCase();
      const mapped = (code === 'kr' ? 'ko' : code) as LangCode;
      if (mapped === 'vi' || mapped === 'en' || mapped === 'ko') {
        void i18n.setLang(mapped, true);
        pushLog({ cmd: raw, lines: [`Language switched -> ${mapped.toUpperCase()} (synced via actsone_studio_lang)`] });
      } else {
        pushLog({ cmd: raw, lines: ['Usage: lang vi | lang en | lang ko'] });
      }
      return;
    }

    if (cmd === 'app') {
      const target = arg.toLowerCase().replace(/^~\/?/, '').replace(/\/$/, '');
      const apps = getStudioApps({ activeId: 'kv', homeUrl: `${bp}${langSuffix}`, hubUrl: envHubUrl });
      const aliasMap: Record<string, string> = {
        '': 'hub',
        hub: 'hub',
        '~': 'hub',
        kv: 'kv',
        bcpp: 'bcpp-handbook',
        handbook: 'bcpp-handbook',
        knowledge: 'bcpp-handbook',
        studio: 'bcpp-studio',
        sop: 'sop',
      };
      const resolvedId = aliasMap[target] || target;
      const hit = apps.find(a => a.id === resolvedId || a.label === target);
      if (!hit) {
        pushLog({ cmd: raw, lines: [`Usage: ${apps.map(a => `app ${a.id === 'hub' ? 'hub' : a.label}`).join(' | ')}`] });
        return;
      }
      if (hit.planned) {
        pushLog({ cmd: raw, lines: [`${hit.name} is planned — not live yet.`] });
        return;
      }
      location.href = hit.url;
      return;
    }

    if (cmd === 'switch' || cmd === 'cd') {
      const t = arg.toLowerCase().replace(/^~\/?/, '').replace(/^kv\//, '').replace(/\/$/, '');
      if (t === '' || t === 'hub' || t === 'archive' || t === 'kv') {
        location.href = `${bp}${langSuffix}`;
        return;
      }
      if (t === 'hince' || t === 'bbia') {
        location.href = `${bp}${t}/${langSuffix}`;
        return;
      }
      if (t === 'formats' || t === 'catalog' || t === 'ai-guide' || t === 'ai-api') {
        const slug = brandSlug === 'hub' ? 'hince' : brandSlug;
        const route = t === 'ai-api' ? 'ai-guide' : t;
        location.href = `${bp}${slug}/${route}/${langSuffix}`;
        return;
      }
      pushLog({ cmd: raw, lines: [`Unknown target "${arg}". Try: switch hince | switch bbia | switch kv | app studio`] });
      return;
    }

    if (cmd === 'palette' || cmd === 'colors') {
      const pal = rec?.data?.palette || [];
      if (!pal.length) {
        pushLog({ cmd: raw, lines: ['Open a brand or unit dossier first to inspect its palette.'] });
        return;
      }
      pushLog({
        cmd: raw,
        lines: [`${rec!.data.name} — ${pal.length} design color tokens (click any chip to copy HEX):`],
        swatches: pal.slice(0, 12).map(c => ({ hex: c.hex, label: `${c.hex} ${c.role || ''}`.trim() })),
      });
      return;
    }

    if (cmd === 'shades') {
      const shs = rec?.data?.shades || [];
      if (!shs.length) {
        pushLog({ cmd: raw, lines: ['No catalog shade lineup on this page.'] });
        return;
      }
      pushLog({
        cmd: raw,
        lines: [`${rec!.data.name} — ${shs.length} catalog shades:`],
        swatches: shs.slice(0, 16).map(s => ({ hex: s.hex || '#E5DCDA', label: `${s.code || ''} ${s.name || ''}`.trim() })),
      });
      return;
    }

    if (cmd === 'tokens') {
      if (!rec || brandSlug === 'hub') {
        pushLog({ cmd: raw, lines: ['Open a dossier page to export CSS tokens.'] });
        return;
      }
      const css = buildCSSTokens(BRANDS[brandSlug].name, brandSlug, rec.data, (s) => i18n.tx(s));
      i18n.copy(css, i18n.t('toast_css'));
      pushLog({ cmd: raw, lines: [`Copied CSS custom properties for ${rec.data.id} (${css.split('\n').length} lines).`] });
      return;
    }

    if (cmd === 'brief') {
      if (!rec || !fmt || brandSlug === 'hub') {
        pushLog({ cmd: raw, lines: ['Open a brand or unit dossier to copy an AI Design Brief.'] });
        return;
      }
      const fk = ['9x16', '4x5', '1x1', '16x9'].includes(arg) ? arg : '9x16';
      const txt = buildAIDesignBrief({
        brandName: BRANDS[brandSlug].name,
        brandSlug,
        basePath: bp,
        rec: { base: rec.base, md: rec.md, jsonPath: rec.jsonPath, board: rec.meta?.board, data: rec.data },
        idx: allIndexes[brandSlug],
        fmt,
        formatKey: fk,
        lang: i18n.lang,
        tx: (s) => i18n.tx(s),
      });
      i18n.copy(txt, i18n.t('toast_brief', { fmt: fk }));
      pushLog({ cmd: raw, lines: [`Copied AI Design Brief (${fk}, ${i18n.lang.toUpperCase()}) for ${rec.data.name}.`] });
      return;
    }

    // Default or `find <query>`: run 1:1 find.ts search
    const q = cmd === 'find' ? arg : raw;
    if (!q) {
      pushLog({ cmd: raw, lines: ['Usage: find <line / collection / shade>'] });
      return;
    }
    const scopes: BrandSlug[] = brandSlug === 'hub' ? ['hince', 'bbia'] : [brandSlug];
    const hits = scopes
      .map(slug => ({ slug, res: findUnit(q, allIndexes[slug], slug) }))
      .filter(h => h.res.match !== null);

    if (!hits.length) {
      pushLog({ cmd: raw, lines: [`No match for "${q}". Try "find chill voyage R037" or "find over glaze 14".`] });
      return;
    }
    const lines: string[] = [];
    const links: { href: string; label: string }[] = [];
    for (const h of hits) {
      const m = h.res.match!;
      lines.push(`[${BRANDS[h.slug].name}] ${m.name} (${m.id}) -> ${h.res.read.join(' -> ')}`);
      if (h.res.shades.length) {
        lines.push(`  shades: ${h.res.shades.map(s => `${s[0]} ${s[1]}`).join(', ')}`);
      }
      links.push({
        href: `${bp}${h.slug}/${m.id}/${langSuffix}${langSuffix ? '&' : '?'}q=${encodeURIComponent(q)}`,
        label: `open ~/kv/${h.slug}/${m.id}`,
      });
    }
    pushLog({ cmd: raw, lines, links });
  }

  function onGlobalKey(e: KeyboardEvent) {
    if (lightbox.open) return;
    if (e.key === 'Escape' && studio.consoleOpen) {
      e.preventDefault();
      studio.consoleOpen = false;
      return;
    }
    const tag = (e.target as HTMLElement | null)?.tagName;
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if (typing) return;
    if (e.key === '`' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      studio.toggleConsole();
    } else if (e.key.toLowerCase() === 't' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      studio.toggleTheme();
    } else if (e.key === '[' && prevHref) {
      location.href = `${prevHref}${langSuffix}`;
    } else if (e.key === ']' && nextHref) {
      location.href = `${nextHref}${langSuffix}`;
    }
  }
</script>

<svelte:window onkeydown={onGlobalKey} />

<!-- Slide-Up Interactive Creative Terminal Drawer -->
{#if studio.consoleOpen}
  <section class="console-drawer" aria-label="Interactive Studio Console">
    <div class="console-head">
      <div style="display:flex;align-items:center;gap:10px;">
        <span class="console-dot"></span>
        <strong>STUDIO CONSOLE</strong>
        <span style="opacity:.6;">{termPath}</span>
      </div>
      <div style="display:flex;gap:6px;align-items:center;">
        <button type="button" class="console-chip" onclick={() => runCommand('palette')}>palette</button>
        <button type="button" class="console-chip" onclick={() => runCommand('brief 9x16')}>brief 9x16</button>
        <button type="button" class="console-chip" onclick={() => runCommand('theme')}>theme</button>
        <button type="button" class="console-chip" onclick={() => runCommand('help')}>help</button>
        <button type="button" class="console-close" onclick={() => { studio.consoleOpen = false; }}>✕</button>
      </div>
    </div>

    <div class="console-log" bind:this={logEl}>
      {#each logs as entry}
        <div class="console-entry">
          <div class="console-cmd"><span class="console-prompt">$</span> {entry.cmd}</div>
          {#each entry.lines as ln}
            <div class="console-line">{ln}</div>
          {/each}
          {#if entry.swatches?.length}
            <div class="console-swatches">
              {#each entry.swatches as sw}
                <button type="button" class="console-swatch" onclick={() => i18n.copy(sw.hex)}>
                  <span class="console-swatch-dot" style:background={sw.hex}></span>
                  <span>{sw.label}</span>
                </button>
              {/each}
            </div>
          {/if}
          {#if entry.links?.length}
            <div class="console-links">
              {#each entry.links as lk}
                <a class="console-link" href={lk.href}>{lk.label} ↗</a>
              {/each}
            </div>
          {/if}
        </div>
      {/each}
    </div>

    <form class="console-form" onsubmit={(e) => { e.preventDefault(); runCommand(); }}>
      <span class="console-prompt">{activeBrand ? activeBrand.slug : 'kv'}@archive:~$</span>
      <input
        bind:this={inputEl}
        bind:value={cmdInput}
        class="console-input"
        type="text"
        placeholder="find chill voyage R037 | palette | brief 9x16 | app studio | theme…"
        autocomplete="off"
      />
      <button type="submit" class="console-run">RUN ↵</button>
    </form>
  </section>
{/if}

<!-- Persistent Hardware-Inspired 28px Bottom Status Rail (actsone.production v1.0) -->
<footer class="statusbar ds-statusbar" role="region" aria-label="Studio status bar">
  <div class="sb-l">
    <span class="sb-mode">{activeBrand ? activeBrand.name.toUpperCase() : 'KV'}</span>
    <span class="sb-path">{termPath}</span>
    {#if pagePos}
      <span class="sb-dim hide-sm">{pagePos}</span>
    {/if}
    <span class="sb-dim hide-md">actsone.production v1.0</span>
  </div>

  <div class="sb-m hide-lg">
    <span><kbd>⌘K</kbd> find</span>
    <span><kbd>`</kbd> console</span>
    <span><kbd>T</kbd> {studio.theme === 'dark' ? 'daylight' : 'midnight'}</span>
    {#if prevHref || nextHref}
      <span><kbd>[</kbd><kbd>]</kbd> prev/next</span>
    {/if}
  </div>

  <div class="sb-r">
    <button type="button" class="sb-btn" onclick={() => studio.toggleConsole()}>
      &gt;_<span class="hide-sm">&nbsp;console</span>
    </button>
    <button type="button" class="sb-btn" onclick={() => studio.toggleTheme()} title="Toggle Daylight / Midnight Studio (T)">
      T · {studio.theme === 'dark' ? 'Midnight' : 'Daylight'}
    </button>
    <button type="button" class="sb-btn hide-sm" onclick={() => void i18n.cycleLang()} title="Switch language (VI / EN / KR)">
      {LANG_SHORT[i18n.lang]}
    </button>
  </div>
</footer>
