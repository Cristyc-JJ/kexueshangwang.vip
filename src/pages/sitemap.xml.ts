import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { BRANDS } from '@/data/brands';
import { WIKI_ENTRIES } from '@/data/wiki';
import { SITE } from '@/data/site';

const STATIC_PATHS = [
  '/',
  '/2026/',
  '/2027/',
  '/about/',
  '/airport/',
  '/airport/2026/',
  '/airport/2027/',
  '/articles/',
  '/brands/',
  '/clients/',
  '/compare/',
  '/corrections/',
  '/disclaimer/',
  '/faq/',
  '/guide/',
  '/lab-tools/',
  '/ladder/',
  '/privacy/',
  '/ranking/',
  '/recommend/ai/',
  '/recommend/cheap/',
  '/recommend/clash/',
  '/recommend/high-speed/',
  '/recommend/iplc/',
  '/recommend/shadowrocket/',
  '/recommend/stable/',
  '/recommend/value/',
  '/search/',
  '/sitemap/',
  '/terms/',
  '/tools/',
  '/updates/',
  '/wiki/',
];

export const GET: APIRoute = async () => {
  const articles = await getCollection('articles');
  const articleUrls = articles.map((a) => ({
    loc: `${SITE.domain}/articles/${a.id}/`,
    lastmod: a.data.updatedAt || SITE.verifiedDate,
  }));
  const brandUrls = BRANDS.map((b) => ({
    loc: `${SITE.domain}/brands/${b.slug}/`,
    lastmod: b.verifiedDate || SITE.verifiedDate,
  }));
  const wikiUrls = WIKI_ENTRIES.map((w) => ({
    loc: `${SITE.domain}/wiki/${w.slug}/`,
    lastmod: SITE.verifiedDate,
  }));
  const staticUrls = STATIC_PATHS.map((p) => ({
    loc: `${SITE.domain}${p}`,
    lastmod: SITE.verifiedDate,
  }));

  const all = [...staticUrls, ...articleUrls, ...brandUrls, ...wikiUrls];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${all
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>
  </url>`
  )
  .join('\n')}
</urlset>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
