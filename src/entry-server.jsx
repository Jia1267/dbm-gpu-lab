/* Build-time pre-rendering: scripts/prerender-routes.mjs calls render() and head() for every route,
   so crawlers and AI tools that do not run JavaScript still get the page content, a page-specific
   title and description, and structured data. In the browser, main.jsx renders the app as usual. */
import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import App from './App.jsx';
import { basePath } from './i18n.jsx';
import { meta } from './seo.js';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

/* route: '/zh/scenarios/streaming' (without the base path) */
export function render(route) {
  return renderToString(<StaticRouter basename={BASE} location={BASE + route}><App /></StaticRouter>);
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* <head> tags for one route */
export function head(route, site) {
  const m = meta(route), b = basePath(route);
  const url = (r) => site + BASE + (r === '/' ? '/' : r);
  const en = b, zhr = b === '/' ? '/zh' : '/zh' + b;
  const ld = m.crumbs.length > 1 ? [...m.ld, { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: m.crumbs.map(([n, r], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: url(r) })) }] : m.ld;
  return {
    lang: m.zh ? 'zh-CN' : 'en',
    tags: [
      `<title>${esc(m.full)}</title>`,
      `<meta name="description" content="${esc(m.desc)}">`,
      `<link rel="canonical" href="${url(route)}">`,
      `<link rel="alternate" hreflang="en" href="${url(en)}">`,
      `<link rel="alternate" hreflang="zh-CN" href="${url(zhr)}">`,
      `<link rel="alternate" hreflang="x-default" href="${url(en)}">`,
      `<meta property="og:title" content="${esc(m.full)}">`,
      `<meta property="og:description" content="${esc(m.desc)}">`,
      `<meta property="og:url" content="${url(route)}">`,
      `<meta property="og:type" content="website">`,
      ...ld.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`),
    ].join('\n'),
  };
}
