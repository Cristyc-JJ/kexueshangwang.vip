import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const DIST = path.resolve('dist');
const SCREENSHOT_DIR = 'C:/Users/Administrator/.gemini/antigravity/brain/f8ebe113-8c1d-46a2-8d98-e68887b132c8/screenshots-v3';
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.xml': 'application/xml; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  let filePath = path.join(DIST, urlPath === '/' ? 'index.html' : urlPath);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }
  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end('Not Found');
    return;
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(4399, '127.0.0.1', resolve));
const BASE = 'http://127.0.0.1:4399';

const VIEWPORTS = [320, 375, 390, 414, 768, 1024, 1280, 1440, 1600, 1920];
const ROUTES = [
  { name: 'home', url: '/' },
  { name: 'annual-2027', url: '/airport/2027/' },
  { name: 'cat-stable', url: '/recommend/stable/' },
  { name: 'brand-featured', url: '/brands/bianyuan-jiedian/' },
  { name: 'wiki-iepl', url: '/wiki/iepl/' },
  { name: 'article-beginner', url: '/articles/complete-beginner-guide/' },
  { name: 'lab-tools', url: '/lab-tools/' },
];

const browser = await chromium.launch({ channel: 'msedge' });
const issues = [];

try {
  // 1. Check all 10 viewports on Home + Tools + Brand
  for (const width of VIEWPORTS) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    for (const r of [ROUTES[0], ROUTES[3], ROUTES[6]]) {
      await page.goto(`${BASE}${r.url}`, { waitUntil: 'networkidle' });
      const check = await page.evaluate(() => {
        const overflow = document.documentElement.scrollWidth > window.innerWidth;
        const h1 = document.querySelector('h1');
        const h1Visible = h1 ? h1.getBoundingClientRect().height > 0 && getComputedStyle(h1).opacity !== '0' : false;
        const footer = document.querySelector('footer');
        const footerStyle = footer ? getComputedStyle(footer) : null;
        return {
          overflow,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          h1Visible,
          footerBg: footerStyle?.backgroundColor,
          footerColor: footerStyle?.color,
        };
      });
      if (check.overflow) {
        issues.push(`OVERFLOW at ${width}px on ${r.url}: scrollWidth=${check.scrollWidth} > innerWidth=${check.innerWidth}`);
      }
      if (!check.h1Visible) {
        issues.push(`H1 not visible at ${width}px on ${r.url}`);
      }
    }
    await context.close();
  }

  // 2. Capture full-page screenshots at 1440px (desktop) and 390px (mobile) for all 7 template types
  const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const dPage = await desktopCtx.newPage();
  for (const r of ROUTES) {
    await dPage.goto(`${BASE}${r.url}`, { waitUntil: 'networkidle' });
    await dPage.screenshot({ path: path.join(SCREENSHOT_DIR, `${r.name}-1440.png`), fullPage: true });
  }

  // Test interactive tools on /lab-tools/
  await dPage.goto(`${BASE}/lab-tools/`, { waitUntil: 'networkidle' });
  await dPage.fill('#te-4k', '10');
  const teText = await dPage.textContent('#te-output');
  if (!teText || !teText.includes('GB/月')) {
    issues.push('Interactive tool #te-output did not compute expected output');
  }
  await desktopCtx.close();

  const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mPage = await mobileCtx.newPage();
  await mPage.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await mPage.screenshot({ path: path.join(SCREENSHOT_DIR, 'home-390.png'), fullPage: true });
  await mobileCtx.close();
} finally {
  await browser.close();
  server.close();
}

console.log(JSON.stringify({ viewportsTested: VIEWPORTS, templatesTested: ROUTES.map((r) => r.url), issues }, null, 2));
if (issues.length > 0) process.exit(1);
