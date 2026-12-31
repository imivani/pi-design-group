import type { APIRoute } from 'astro';
import { projects, projectPath } from '../data/projects';
import { services, servicePath } from '../data/services';

export const GET: APIRoute = ({ site }) => {
  const base = import.meta.env.BASE_URL;
  const paths = [base, base + 'projects/', base + 'about', base + 'contact', base + 'services', base + 'approach', base + 'privacy', ...services.map(service => servicePath(service, base)), ...projects.map(project => projectPath(project, base))];
  const urls = paths.map(path => `  <url><loc>${new URL(path.replace(/\/?$/, '/'), site).href}</loc></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
