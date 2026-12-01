import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';

const site = process.env.KV_SITE_URL || 'https://marketingactsonevn-dot.github.io';
const base = process.env.KV_BASE_PATH || '/';

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'always',
  integrations: [svelte()],
  build: {
    assets: '_astro',
  },
});
