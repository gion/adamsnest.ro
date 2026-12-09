// Indexable pages, discovered from src/pages so renames flow through to the
// sitemap and llms.txt. Skips redirect stubs, prototypes (/v/), endpoints and 404.
const sources = import.meta.glob('../pages/**/*.astro', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

// Live but unlisted (no sitemap, no llms.txt) until the band approves them.
const HIDDEN = ['/istoric/'];

export interface PageInfo { path: string; title?: string; description?: string }

const attr = (src: string, name: string) =>
  src.match(new RegExp(`\\b${name}="([^"]+)"`))?.[1] ?? src.match(new RegExp(`\\b${name}='([^']+)'`))?.[1];

export const PAGES: PageInfo[] = Object.entries(sources)
  .filter(([, src]) => !/return\s+Astro\.redirect\(/.test(src))
  .map(([file, src]) => {
    let path = file.replace('../pages', '').replace(/\.astro$/, '').replace(/\/index$/, '');
    path = path === '' ? '/' : `${path}/`;
    return { path, title: attr(src, 'title'), description: attr(src, 'description') };
  })
  .filter((p) => !p.path.startsWith('/v/') && !HIDDEN.includes(p.path) && !p.path.includes('[') && p.path !== '/404/')
  .sort((a, b) => (a.path === '/' ? -1 : b.path === '/' ? 1 : a.path.localeCompare(b.path)));
