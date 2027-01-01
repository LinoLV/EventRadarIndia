import type { EventRecord } from '../types/event';
import { citySlug } from './taxonomy';
import { sortEvents } from './eventUtils';

const modules = import.meta.glob<EventRecord>('../data/events/*.json', {
  eager: true,
  import: 'default',
});

function loadEvents(): EventRecord[] {
  return Object.values(modules)
    .filter((e): e is EventRecord => !!e && typeof e === 'object' && e.status === 'approved')
    .map((e) => ({ ...e, timezone: e.timezone || 'Asia/Kolkata' }));
}

export const ALL_EVENTS: EventRecord[] = sortEvents(loadEvents(), 'upcoming');

export function getEventById(id: string): EventRecord | undefined {
  return ALL_EVENTS.find((e) => e.id === id);
}

export interface CitySummary {
  name: string;
  slug: string;
  state: string;
  count: number;
}

export function getCitySummaries(events: EventRecord[] = ALL_EVENTS): CitySummary[] {
  const map = new Map<string, CitySummary>();
  for (const e of events) {
    const slug = citySlug(e.city);
    const existing = map.get(slug);
    if (existing) existing.count += 1;
    else map.set(slug, { name: e.city, slug, state: e.state, count: 1 });
  }
  return Array.from(map.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function getCityBySlug(slug: string, events: EventRecord[] = ALL_EVENTS): CitySummary | undefined {
  return getCitySummaries(events).find((c) => c.slug === slug);
}

export function getStateSummaries(events: EventRecord[] = ALL_EVENTS): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const e of events) counts.set(e.state, (counts.get(e.state) ?? 0) + 1);
  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}
