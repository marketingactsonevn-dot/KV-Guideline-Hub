<script lang="ts">
  import { i18n } from '../lib/lang.svelte';
</script>

{#if i18n.toastMsg}
  <div class="toast" role="status" aria-live="polite">
    {i18n.toastMsg}
  </div>
{/if}
