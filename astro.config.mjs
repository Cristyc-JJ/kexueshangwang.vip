import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://kexueshangwang.vip',
  trailingSlash: 'always',
  integrations: [
    mdx(),
    sitemap({
      filter: (page) => !page.includes('/404'),
      lastmod: new Date('2026-12-17T00:00:00Z'),
    }),
  ],
  build: {
    format: 'directory',
  },
});
