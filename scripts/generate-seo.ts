import { mkdirSync, writeFileSync } from 'node:fs';
import { loadPublished } from './lib/repo';
import { CATEGORIES, citySlug } from '../src/lib/taxonomy';
import { getUpcomingEvents } from '../src/lib/eventUtils';
import type { EventRecord } from '../src/types/event';

const BASE = (process.env.SITE_URL || 'http://localhost:5173').replace(/\/+$/, '');
const PUBLIC_DIR = 'public';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function main(): void {
  mkdirSync(PUBLIC_DIR, { recursive: true });
  const events = loadPublished()
    .filter((f) => f.record)
    .map((f) => f.record as EventRecord);
  const upcoming = getUpcomingEvents(events);

  const urls: { loc: string; lastmod?: string; changefreq?: string; priority?: string }[] = [
    { loc: `${BASE}/`, changefreq: 'daily', priority: '1.0' },
    { loc: `${BASE}/events`, changefreq: 'daily', priority: '0.9' },
    { loc: `${BASE}/cities`, changefreq: 'weekly', priority: '0.7' },
    { loc: `${BASE}/categories`, changefreq: 'weekly', priority: '0.7' },
    { loc: `${BASE}/submit`, changefreq: 'monthly', priority: '0.6' },
    { loc: `${BASE}/about`, changefreq: 'monthly', priority: '0.4' },
    { loc: `${BASE}/guidelines`, changefreq: 'monthly', priority: '0.3' },
    { loc: `${BASE}/contact`, changefreq: 'monthly', priority: '0.3' },
  ];

  for (const cat of CATEGORIES) {
    urls.push({ loc: `${BASE}/categories/${cat.slug}`, changefreq: 'weekly', priority: '0.6' });
  }

  const cities = new Map<string, string>();
  for (const e of upcoming) cities.set(citySlug(e.city), e.submittedAt.slice(0, 10));
  for (const [slug, lastmod] of cities) {
    urls.push({ loc: `${BASE}/cities/${slug}`, lastmod, changefreq: 'weekly', priority: '0.6' });
  }

  for (const e of events) {
    urls.push({
      loc: `${BASE}/events/${e.id}`,
      lastmod: e.submittedAt.slice(0, 10),
      changefreq: e.endDate < new Date().toISOString().slice(0, 10) ? 'monthly' : 'weekly',
      priority: '0.8',
    });
  }

  const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(
      (u) =>
        `  <url>\n    <loc>${escapeXml(u.loc)}</loc>${
          u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ''
        }${u.changefreq ? `\n    <changefreq>${u.changefreq}</changefreq>` : ''}${
          u.priority ? `\n    <priority>${u.priority}</priority>` : ''
        }\n  </url>`,
    ),
    '</urlset>',
    '',
  ].join('\n');

  const robots = ['User-agent: *', 'Allow: /', '', `Sitemap: ${BASE}/sitemap.xml`, ''].join('\n');

  writeFileSync(`${PUBLIC_DIR}/sitemap.xml`, sitemap, 'utf8');
  writeFileSync(`${PUBLIC_DIR}/robots.txt`, robots, 'utf8');
  console.log(`Generated robots.txt and sitemap.xml with ${urls.length} URLs for ${BASE}`);
}

main();
