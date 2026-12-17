import fs from 'node:fs';
import path from 'node:path';
import { BRANDS } from '../src/data/brands';
import { BRAND_DEEP_ANALYSIS } from '../src/data/brand-analysis';
import { WIKI_ENTRIES } from '../src/data/wiki';

const DIST_DIR = path.resolve('dist');
const REPORTS_DIR = path.resolve('reports');
const PROGRESS_FILE = path.resolve('content-progress.json');
const MIN_CJK = 1000;

interface PageRecord {
  url: string;
  category: string;
  title: string;
  sourceFile: string;
  sourceCjk: number;
  renderedCjk: number;
  meets10k: boolean;
}

function countCjk(text: string): number {
  return (text.match(/[\u4e00-\u9fff]/g) || []).length;
}

function stripHtmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<aside[\s\S]*?<\/aside>/gi, ' ')
    .replace(/<header[\s\S]*?<\/header>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractArticleBodyCjk(html: string): number {
  // Extract primary <article> or <main> content, excluding nav, aside, header, footer
  const articleMatch = html.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
  const targetHtml = articleMatch ? articleMatch[1] : (html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)?.[1] || '');
  // Exclude shared bottom disclosure / CTA / related boxes
  const cleaned = targetHtml
    .replace(/<div class="reader-bottom-nav[\s\S]*?<\/div>/gi, ' ')
    .replace(/<section class="reader-related[\s\S]*?<\/section>/gi, ' ')
    .replace(/<section class="book-definition-box" aria-label="本章知识总结与参考">[\s\S]*?<\/section>/gi, ' ');
  return countCjk(stripHtmlToText(cleaned));
}

function csvEscape(v: string | number | boolean): string {
  const s = String(v);
  return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
}

function collectTargets(): { url: string; category: string; title: string; sourceFile: string; sourceCjk: number }[] {
  const targets: { url: string; category: string; title: string; sourceFile: string; sourceCjk: number }[] = [];

  // 1. Markdown articles
  const artDir = path.resolve('src/content/articles');
  for (const f of fs.readdirSync(artDir).filter((x) => x.endsWith('.md'))) {
    const raw = fs.readFileSync(path.join(artDir, f), 'utf-8');
    const title = raw.match(/title:\s*"([^"]+)"/)?.[1] || f;
    const body = raw.replace(/^---[\s\S]*?---/, '').trim();
    targets.push({
      url: `/articles/${f.replace(/\.md$/, '')}/`,
      category: '深度文章',
      title,
      sourceFile: `src/content/articles/${f}`,
      sourceCjk: countCjk(body),
    });
  }

  // 2. 80 Wiki entries
  for (const w of WIKI_ENTRIES) {
    const srcText = [w.summary, w.definition, w.principle, w.applicability, w.misconception, w.longBody || ''].join(' ');
    targets.push({
      url: `/wiki/${w.slug}/`,
      category: '网络百科',
      title: w.title,
      sourceFile: `src/data/wiki.ts#${w.slug}`,
      sourceCjk: countCjk(srcText),
    });
  }

  // 3. 12 Brand detail pages
  for (const b of BRANDS) {
    const srcText = [
      b.tagline,
      b.summary,
      b.positioning,
      b.advantages.join(' '),
      b.limitations.join(' '),
      b.faqs.map((f) => f.q + ' ' + f.a).join(' '),
      BRAND_DEEP_ANALYSIS[b.slug] || '',
    ].join(' ');
    targets.push({
      url: `/brands/${b.slug}/`,
      category: '品牌档案',
      title: b.name,
      sourceFile: `src/data/brands.ts#${b.slug}`,
      sourceCjk: countCjk(srcText),
    });
  }

  // 4. Ranking, annual, guide & recommend topic pages
  const topicPages: [string, string, string][] = [
    ['/airport/', '机场推荐', 'src/pages/airport/index.astro'],
    ['/airport/2026/', '2026机场推荐', 'src/pages/airport/2026.astro'],
    ['/airport/2027/', '2027机场推荐', 'src/pages/airport/2027.astro'],
    ['/ladder/', '梯子推荐', 'src/pages/ladder/index.astro'],
    ['/2026/', '2026科学上网', 'src/pages/2026/index.astro'],
    ['/2027/', '2027科学上网', 'src/pages/2027/index.astro'],
    ['/recommend/stable/', '稳定机场推荐', 'src/pages/recommend/stable.astro'],
    ['/recommend/cheap/', '便宜梯子推荐', 'src/pages/recommend/cheap.astro'],
    ['/recommend/value/', '性价比机场推荐', 'src/pages/recommend/value.astro'],
    ['/recommend/high-speed/', '高速机场推荐', 'src/pages/recommend/high-speed.astro'],
    ['/recommend/ai/', 'AI机场选购', 'src/pages/recommend/ai.astro'],
    ['/recommend/iplc/', 'IPLC/IEPL专线榜', 'src/pages/recommend/iplc.astro'],
    ['/recommend/clash/', 'Clash机场指南', 'src/pages/recommend/clash.astro'],
    ['/recommend/shadowrocket/', '小火箭机场指南', 'src/pages/recommend/shadowrocket.astro'],
  ];
  for (const [url, title, sourceFile] of topicPages) {
    const raw = fs.readFileSync(path.resolve(sourceFile), 'utf-8');
    targets.push({
      url,
      category: '专题榜单',
      title,
      sourceFile,
      sourceCjk: countCjk(stripHtmlToText(raw.replace(/^---[\s\S]*?---/, ''))),
    });
  }

  return targets;
}

function run() {
  if (!fs.existsSync(DIST_DIR)) {
    console.error('ERROR: dist/ not found. Run npm run build first.');
    process.exit(1);
  }
  fs.mkdirSync(REPORTS_DIR, { recursive: true });

  const isBeforeMode = process.argv.includes('--before');
  const targets = collectTargets();
  const records: PageRecord[] = [];

  for (const t of targets) {
    const htmlPath = path.join(DIST_DIR, t.url.replace(/^\//, ''), 'index.html');
    const html = fs.existsSync(htmlPath) ? fs.readFileSync(htmlPath, 'utf-8') : '';
    const renderedCjk = html ? extractArticleBodyCjk(html) : 0;
    records.push({
      ...t,
      renderedCjk,
      meets10k: t.sourceCjk >= MIN_CJK && renderedCjk >= MIN_CJK,
    });
  }

  const csvHeader = 'url,category,title,source_file,source_cjk,rendered_cjk,meets_10k';
  const csvRows = records.map((r) =>
    [
      csvEscape(r.url),
      csvEscape(r.category),
      csvEscape(r.title),
      csvEscape(r.sourceFile),
      r.sourceCjk,
      r.renderedCjk,
      r.meets10k,
    ].join(',')
  );

  const outCsv = isBeforeMode ? 'article-wordcount-before.csv' : 'article-wordcount-after.csv';
  fs.writeFileSync(path.join(REPORTS_DIR, outCsv), [csvHeader, ...csvRows].join('\n'), 'utf-8');

  // Update content-progress.json
  const progress = {
    updatedAt: new Date().toISOString(),
    minCjkRequired: MIN_CJK,
    totalPages: records.length,
    completedPages: records.filter((r) => r.meets10k).length,
    pendingPages: records.filter((r) => !r.meets10k).length,
    totalSourceCjk: records.reduce((s, r) => s + r.sourceCjk, 0),
    totalRenderedCjk: records.reduce((s, r) => s + r.renderedCjk, 0),
    queue: records.map((r) => ({
      url: r.url,
      category: r.category,
      title: r.title,
      sourceCjk: r.sourceCjk,
      renderedCjk: r.renderedCjk,
      status: r.meets10k ? 'completed' : 'pending',
    })),
  };
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(progress, null, 2), 'utf-8');

  const sorted = [...records].sort((a, b) => a.renderedCjk - b.renderedCjk);
  const failing = records.filter((r) => !r.meets10k);

  console.log(
    JSON.stringify(
      {
        mode: isBeforeMode ? 'before-baseline' : 'wordcount-gate',
        totalDetailPages: records.length,
        completed10k: records.length - failing.length,
        failingCount: failing.length,
        totalSourceCjk: progress.totalSourceCjk,
        totalRenderedCjk: progress.totalRenderedCjk,
        minRenderedPage: sorted[0] ? { url: sorted[0].url, renderedCjk: sorted[0].renderedCjk } : null,
        maxRenderedPage: sorted[sorted.length - 1]
          ? { url: sorted[sorted.length - 1].url, renderedCjk: sorted[sorted.length - 1].renderedCjk }
          : null,
        reportFile: `reports/${outCsv}`,
      },
      null,
      2
    )
  );

  if (!isBeforeMode && failing.length > 0) {
    console.error(`\nWORDCOUNT GATE FAILED: ${failing.length} / ${records.length} detail pages are below ${MIN_CJK} CJK characters.`);
    process.exit(1);
  }
}

run();
