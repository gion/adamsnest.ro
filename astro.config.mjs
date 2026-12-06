// @ts-check
import { defineConfig } from 'astro/config';

// GitHub Pages serves the site at https://gion.github.io/adamsnest.ro/ until the
// adamsnest.ro domain is connected. The deploy workflow sets SITE_URL and
// BASE_PATH; locally (and on the real domain) the base is "/".
export default defineConfig({
  site: process.env.SITE_URL || 'https://adamsnest.ro',
  base: process.env.BASE_PATH || '/',
  i18n: {
    defaultLocale: 'ro',
    locales: ['ro', 'en'],
  },
});
