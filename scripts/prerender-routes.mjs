/* After `vite build` (client) and `vite build --ssr src/entry-server.jsx --outDir dist-ssr`:
   write every real route as static HTML with its content, title, description and structured data,
   so crawlers and AI tools that do not run JavaScript can read it. GitHub Pages serves these with status 200
   (both /x from x.html and /x/ from x/index.html). The browser then renders the app as usual.
   Unknown paths get 404.html: the plain app shell. Also writes sitemap.xml and robots.txt.
   Routes come from the data files, so new GPUs and guides are covered. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const SITE = (process.env.SITE_URL || 'https://jia1267.github.io').replace(/\/$/, '');
const BASE = (process.env.BASE_PATH || '/').replace(/\/$/, '');
const { render, head } = await import(pathToFileURL(path.join(root, 'dist-ssr', 'entry-server.js')).href);

const gpus = [...read('src/data/gpus.js').matchAll(/\{id:'([\w-]+)'/g)].map((m) => m[1]);
const guides = [...read('src/data/scenarios.js').matchAll(/^\s{4}id: '([\w-]+)', img:/gm), ...read('src/data/scenarios2.js').matchAll(/^\s{4}id: '([\w-]+)', img:/gm)].map((m) => m[1]);
if (!gpus.length || !guides.length) throw new Error(`route discovery failed: ${gpus.length} GPUs, ${guides.length} guides`);

const pages = ['/workloads', '/gpus', '/advisor', '/advisor/1', '/advisor/2', '/advisor/3', '/advisor/4', '/models', '/benchmarks', '/scenarios',
  ...gpus.map((id) => '/gpu/' + id), ...guides.map((id) => '/scenarios/' + id)];
const routes = ['/', '/zh', ...pages, ...pages.map((p) => '/zh' + p)];

const shell = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
if (!shell.includes('<div id="root"></div>')) throw new Error('index.html has no empty #root');
fs.writeFileSync(path.join(dist, '404.html'), shell);

const titleRe = /<title>[^<]*<\/title>\s*<meta name="description"[^>]*>/;
let n = 0, chars = 0;
for (const r of routes) {
  const h = head(r, SITE), body = render(r);
  const html = shell.replace('<html lang="en">', `<html lang="${h.lang}">`).replace(titleRe, h.tags).replace('<div id="root"></div>', `<div id="root">${body}</div>`);
  const files = r === '/' ? [path.join(dist, 'index.html')] : [path.join(dist, r + '.html'), path.join(dist, r.slice(1), 'index.html')];
  for (const f of files) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); }
  n++; chars += body.length;
}

/* advisor steps 2-4 depend on answers, so only step 1 goes in the sitemap */
const listed = routes.filter((r) => !/\/advisor\/[234]$/.test(r));
const day = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(dist, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  listed.map((r) => `  <url><loc>${SITE}${BASE}${r === '/' ? '/' : r}</loc><lastmod>${day}</lastmod></url>`).join('\n') + '\n</urlset>\n');
fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE}${BASE}/sitemap.xml\n`);

console.log(`prerender-routes: ${n} routes with content (avg ${Math.round(chars / n / 1024)} KB HTML), ${listed.length} in sitemap.xml; ${gpus.length} GPUs, ${guides.length} guides, 2 languages`);
