import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import { SITE } from '@/data/site';

export async function GET(context: { site: URL }) {
  const articles = await getCollection('articles');
  return rss({
    title: `${SITE.name}｜kexueshangwang.vip`,
    description: SITE.description,
    site: context.site,
    items: articles.map((post) => ({
      title: post.data.title,
      pubDate: new Date(post.data.publishedAt),
      description: post.data.description,
      link: `/articles/${post.id}/`,
    })),
    customData: '<language>zh-cn</language>',
  });
}
