import type { APIRoute } from 'astro';
import { PAGES } from '../scripts/pages';
import { u } from '../scripts/url';

export const GET: APIRoute = ({ site }) => {
  const today = new Date().toISOString().slice(0, 10);
  const urls = PAGES.map((p) => {
    const loc = new URL(u(p.path), site).href;
    const prio = p.path === '/' ? '1.0' : p.path === '/concerte/' ? '0.9' : '0.6';
    return `  <url><loc>${loc}</loc><lastmod>${today}</lastmod><priority>${prio}</priority></url>`;
  }).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
