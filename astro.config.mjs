import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  site: process.env.PORTFOLIO_ORIGIN || 'https://tz-orbit-preview.pages.dev',
  server: { host: '127.0.0.1', port: 4321 },
  devToolbar: { enabled: false }
});
