<script lang="ts">
  import { BRAND_LIST } from '../lib/brands';
  import { i18n, studio } from '../lib/lang.svelte';
  import type { BrandSlug } from '../lib/types';

  interface Props {
    brandSlug: BrandSlug | 'hub';
    pageKind: string;
    basePath: string;
    class?: string;
  }

  let { brandSlug, pageKind, basePath, class: cls = '' }: Props = $props();

  const bp = $derived(basePath.replace(/\/?$/, '/'));
  const langSuffix = $derived(i18n.lang === 'vi' ? '' : `?lang=${i18n.lang}`);
  // Same page on the other brand (catalog → catalog…); brand and unit pages land on the brand home.
  const rest = $derived(['catalog', 'formats', 'ai-guide'].includes(pageKind) ? `${pageKind}/` : '');
</script>

<!-- Official Brand Logo Switcher Toggle (hince | BBIA): top bar, and the drawer on phones -->
<nav class="brand-switch {cls}" aria-label="Switch brand">
  {#each BRAND_LIST as b (b.slug)}
    {@const isAct = brandSlug === b.slug}
    <a
      class="bs-brand"
      class:bs-hince={b.slug === 'hince'}
      class:bs-bbia={b.slug === 'bbia'}
      class:is-active={isAct}
      href={`${bp}${b.slug}/${rest}${langSuffix}`}
      data-brand-switch={b.slug}
      aria-label={`Switch to ${b.name}`}
      aria-current={isAct ? 'page' : undefined}
      title={b.name}
    >
      <img
        src={`${bp}brands/${b.slug}/${((isAct || studio.theme === 'dark') ? b.logoWhiteSvg : b.logoSvg).replace(/^\//, '')}`}
        alt={b.name}
      />
    </a>
  {/each}
</nav>
