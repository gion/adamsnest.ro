// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://adamsnest.ro',
  i18n: {
    defaultLocale: 'ro',
    locales: ['ro', 'en'],
  },
});
