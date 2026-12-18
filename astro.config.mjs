import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://huxiaoxing0.github.io',
  output: 'static',
  trailingSlash: 'always',
  prerenderConflictBehavior: 'error',
  devToolbar: { enabled: false },
  integrations: [sitemap({ filter: (url) => !/\/(?:notes|map\/[^/]+)\/$/.test(new URL(url).pathname) })],
});
