// @ts-check
import { defineConfig } from 'astro/config';

// Served at https://adamsnest.ro (GitHub Pages + custom domain). BASE_PATH is
// only needed for a sub-path deploy such as https://gion.github.io/adamsnest.ro/.
export default defineConfig({
  site: process.env.SITE_URL || 'https://adamsnest.ro',
  base: process.env.BASE_PATH || '/',
  i18n: {
    defaultLocale: 'ro',
    locales: ['ro', 'en'],
  },
});
