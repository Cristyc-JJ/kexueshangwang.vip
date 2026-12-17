import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const articles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articles' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    category: z.string(),
    publishedAt: z.string(),
    updatedAt: z.string(),
    author: z.string().default('科学上网编辑部'),
    reviewer: z.string().default('网络工程与合规审校组'),
    isPillar: z.boolean().default(false),
    featuredOrder: z.number().optional(),
    relatedLinks: z
      .array(
        z.object({
          label: z.string(),
          href: z.string(),
        })
      )
      .default([]),
  }),
});

export const collections = { articles };
