<script lang="ts">
  import { i18n, lightbox } from '../lib/lang.svelte';

  function onKeydown(e: KeyboardEvent) {
    if (!lightbox.open) return;
    if (e.key === 'Escape') lightbox.close();
    else if (e.key === 'ArrowLeft') lightbox.step(-1);
    else if (e.key === 'ArrowRight') lightbox.step(1);
  }
</script>

<svelte:window onkeydown={onKeydown} />

{#if lightbox.open && lightbox.items[lightbox.idx]}
  {@const cur = lightbox.items[lightbox.idx]}
  <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
  <div class="lb-overlay" role="dialog" aria-modal="true" onclick={(e) => { if (e.target === e.currentTarget) lightbox.close(); }}>
    <div class="lb-bar">
      <div style="font-family:var(--mono);font-size:12px;opacity:.85;">
        {lightbox.idx + 1} / {lightbox.items.length}
      </div>
      <div style="display:flex;gap:8px;align-items:center;">
        <a class="btn btn-sm" href={cur.src} download target="_blank" rel="noopener" style="background:rgba(255,255,255,.14);color:#fff;border-color:rgba(255,255,255,.3);">
          {i18n.t('lb_download')}
        </a>
        <button type="button" class="btn btn-sm" onclick={() => lightbox.close()} style="background:rgba(255,255,255,.14);color:#fff;border-color:rgba(255,255,255,.3);">
          ✕ Esc
        </button>
      </div>
    </div>

    {#if lightbox.items.length > 1}
      <button type="button" class="lb-nav lb-prev" aria-label="Previous image" onclick={() => lightbox.step(-1)}>‹</button>
      <button type="button" class="lb-nav lb-next" aria-label="Next image" onclick={() => lightbox.step(1)}>›</button>
    {/if}

    <img class="lb-img" src={cur.src} alt={cur.cap} />
    {#if cur.cap}
      <div class="lb-cap">{cur.cap}</div>
    {/if}
  </div>
{/if}
