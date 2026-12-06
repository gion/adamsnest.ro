// Prefix site-relative paths with Astro's base (e.g. /adamsnest.ro on GitHub
// Pages before the custom domain is live; just "" on adamsnest.ro).
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export const u = (path: string): string => BASE + path;
