import { useEffect } from 'react';
import type { EventRecord } from '../types/event';
import { SITE_URL } from './config';

export const SITE_NAME = 'EventRadarIndia';
export const DEFAULT_DESCRIPTION =
  'EventRadarIndia is a free community-powered guide to events across India. Find music, festivals, tech meetups, workshops and more in your city.';

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string): void {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export interface SeoInput {
  title: string;
  description?: string;
  path: string;
  image?: string;
  type?: 'website' | 'article';
  jsonLd?: Record<string, unknown> | null;
  noindex?: boolean;
}

export function canonicalUrl(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  if (SITE_URL) return `${SITE_URL}${cleanPath === '/' ? '/' : cleanPath}`;
  return `${base.replace(/\/$/, '')}${cleanPath === '/' ? '/' : cleanPath}`;
}

export function useSeo(input: SeoInput): void {
  const { title, description = DEFAULT_DESCRIPTION, path, image, type = 'website', jsonLd, noindex } = input;
  const fullTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
  const canonical = canonicalUrl(path);

  useEffect(() => {
    document.title = fullTitle;
    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');
    upsertLink('canonical', canonical);

    upsertMeta('property', 'og:site_name', SITE_NAME);
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:type', type);
    upsertMeta('property', 'og:url', canonical);
    const iconImage = image || new URL(`${import.meta.env.BASE_URL || '/'}icon.png`, window.location.origin).href;
    upsertMeta('property', 'og:image', iconImage);

    upsertMeta('name', 'twitter:card', image ? 'summary_large_image' : 'summary');
    upsertMeta('name', 'twitter:title', fullTitle);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', iconImage);

    const scriptId = 'eventradar-jsonld';
    const existing = document.getElementById(scriptId);
    if (existing) existing.remove();
    if (jsonLd) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }
  }, [fullTitle, description, canonical, image, type, jsonLd, noindex]);
}

export function eventJsonLd(event: EventRecord, url: string): Record<string, unknown> {
  const start = `${event.startDate}T${event.startTime || '09:00'}:00+05:30`;
  const end = `${event.endDate}T${event.endTime || '18:00'}:00+05:30`;
  const attendanceMode =
    event.eventType === 'online'
      ? 'https://schema.org/OnlineEventAttendanceMode'
      : event.eventType === 'hybrid'
        ? 'https://schema.org/MixedEventAttendanceMode'
        : 'https://schema.org/OfflineEventAttendanceMode';
  const location =
    event.eventType === 'online'
      ? { '@type': 'VirtualLocation', url: event.registrationUrl || url }
      : {
          '@type': 'Place',
          name: event.venue,
          address: {
            '@type': 'PostalAddress',
            streetAddress: event.address || event.venue,
            addressLocality: event.city,
            addressRegion: event.state,
            addressCountry: 'IN',
          },
        };
  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.title,
    description: event.description,
    startDate: start,
    endDate: end,
    eventAttendanceMode: attendanceMode,
    eventStatus: 'https://schema.org/EventScheduled',
    location,
    image: event.imageUrl ? [event.imageUrl] : undefined,
    url,
    organizer: { '@type': 'Organization', name: event.organizer, url: event.organizerWebsite },
    ...(event.priceType === 'free'
      ? {
          isAccessibleForFree: true,
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'INR',
            availability: 'https://schema.org/InStock',
            url: event.registrationUrl || url,
            validFrom: event.submittedAt,
          },
        }
      : {
          isAccessibleForFree: false,
          offers: {
            '@type': 'Offer',
            price: event.price ?? undefined,
            priceCurrency: 'INR',
            availability: 'https://schema.org/InStock',
            url: event.registrationUrl || url,
            validFrom: event.submittedAt,
          },
        }),
  };
}

export function breadcrumbJsonLd(items: { name: string; url?: string }[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      ...(item.url ? { item: item.url } : {}),
    })),
  };
}
