import { defineConfig } from 'astro/config';
import { writeFile } from 'node:fs/promises';

const site = new URL(process.env.SITE_URL || 'https://pi-design-group.vercel.app');
const practiceDomain = site.hostname === 'pidesigngroup.ca';
export default defineConfig({
  output: 'static',
  // Public address used for canonical links, share images and the sitemap.
  site: site.origin,
  devToolbar: { enabled: false },
  base: practiceDomain ? '/' : process.env.SITE_BASE || '/',
  // Squarespace published /home in its sitemap. Existing bookmarks should
  // open the homepage, and the alias must stay out of the new sitemap.
  redirects: practiceDomain ? { '/home': '/' } : {},
  integrations: practiceDomain ? [{
    name: 'pi-pages-domain',
    hooks: {
      'astro:build:done': ({ dir }) => writeFile(new URL('CNAME', dir), site.hostname + '\n'),
    },
  }] : [],
  server: { host: '127.0.0.1', port: 4321 },
});
