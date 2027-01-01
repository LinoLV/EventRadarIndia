import type { EventRecord } from '../types/event';
import { todayIST } from './validation';
import { citySlug } from './taxonomy';

export type DateRangeFilter = 'all' | 'today' | 'weekend' | 'week' | 'month';
export type PriceFilter = 'all' | 'free' | 'paid';
export type TypeFilter = 'all' | 'online' | 'offline' | 'hybrid';
export type SortOption = 'upcoming' | 'newest' | 'title';

export interface EventFilters {
  query?: string;
  city?: string;
  state?: string;
  category?: string;
  dateRange?: DateRangeFilter;
  price?: PriceFilter;
  type?: TypeFilter;
  sort?: SortOption;
}

export function isEventExpired(event: Pick<EventRecord, 'endDate'>, today: string = todayIST()): boolean {
  return event.endDate < today;
}

export function getUpcomingEvents(events: EventRecord[], today: string = todayIST()): EventRecord[] {
  return events.filter((e) => !isEventExpired(e, today));
}

function parseDate(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

function addDays(date: string, days: number): string {
  const d = parseDate(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function formatDate(date: string, withWeekday = false): string {
  const d = parseDate(date);
  const core = `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  return withWeekday ? `${WEEKDAYS[d.getUTCDay()]}, ${core}` : core;
}

export function formatEventDates(event: Pick<EventRecord, 'startDate' | 'endDate'>): string {
  if (event.startDate === event.endDate) return formatDate(event.startDate, true);
  const start = parseDate(event.startDate);
  const end = parseDate(event.endDate);
  if (start.getUTCFullYear() === end.getUTCFullYear() && start.getUTCMonth() === end.getUTCMonth()) {
    return `${start.getUTCDate()}–${formatDate(event.endDate, true)}`;
  }
  return `${formatDate(event.startDate, true)} – ${formatDate(event.endDate, true)}`;
}

export function formatTime(time?: string): string {
  if (!time) return '';
  const [h, m] = time.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatEventTime(event: Pick<EventRecord, 'startTime' | 'endTime'>): string {
  if (!event.startTime && !event.endTime) return '';
  if (event.startTime && event.endTime) return `${formatTime(event.startTime)} – ${formatTime(event.endTime)} IST`;
  return `${formatTime(event.startTime || event.endTime)} IST`;
}

export function formatPrice(event: Pick<EventRecord, 'priceType' | 'price'>): string {
  if (event.priceType === 'free') return 'Free';
  if (typeof event.price === 'number' && event.price > 0) {
    return `From ₹${event.price.toLocaleString('en-IN')}`;
  }
  return 'Paid';
}

export function dateWindow(range: DateRangeFilter, today: string = todayIST()): { from: string; to: string } | null {
  if (range === 'all') return null;
  if (range === 'today') return { from: today, to: today };
  if (range === 'week') return { from: today, to: addDays(today, 6) };
  if (range === 'month') return { from: today, to: addDays(today, 29) };
  const dow = parseDate(today).getUTCDay();
  if (dow === 0) return { from: addDays(today, -1), to: today };
  const daysToSat = (6 - dow + 7) % 7;
  const sat = addDays(today, daysToSat);
  return { from: sat, to: addDays(sat, 1) };
}

export function normalizeQuery(query: string): string {
  return query.toLowerCase().replace(/\s+/g, ' ').trim();
}

export function searchEvents(events: EventRecord[], query: string): EventRecord[] {
  const q = normalizeQuery(query);
  if (!q) return events;
  const terms = q.split(' ').filter(Boolean);
  return events.filter((e) => {
    const haystack = normalizeQuery(
      `${e.title} ${e.description} ${e.category} ${e.city} ${e.state} ${e.venue} ${e.organizer}`,
    );
    return terms.every((t) => haystack.includes(t));
  });
}

export function sortEvents(events: EventRecord[], sort: SortOption = 'upcoming'): EventRecord[] {
  const list = [...events];
  if (sort === 'title') {
    return list.sort((a, b) => a.title.localeCompare(b.title));
  }
  if (sort === 'newest') {
    return list.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  }
  return list.sort((a, b) => {
    const byDate = a.startDate.localeCompare(b.startDate);
    if (byDate !== 0) return byDate;
    return (a.startTime ?? '99:99').localeCompare(b.startTime ?? '99:99');
  });
}

export interface FilterOptions {
  today?: string;
  includeExpired?: boolean;
}

export function filterEvents(events: EventRecord[], filters: EventFilters, opts: FilterOptions = {}): EventRecord[] {
  const today = opts.today ?? todayIST();
  let result = opts.includeExpired ? [...events] : getUpcomingEvents(events, today);

  if (filters.query) result = searchEvents(result, filters.query);
  if (filters.city) {
    const city = citySlug(filters.city);
    result = result.filter((e) => citySlug(e.city) === city);
  }
  if (filters.state) {
    result = result.filter((e) => e.state === filters.state);
  }
  if (filters.category) {
    result = result.filter((e) => e.category === filters.category);
  }
  if (filters.price && filters.price !== 'all') {
    result = result.filter((e) => e.priceType === filters.price);
  }
  if (filters.type && filters.type !== 'all') {
    result = result.filter((e) => e.eventType === filters.type);
  }
  const window = dateWindow(filters.dateRange ?? 'all', today);
  if (window) {
    result = result.filter((e) => e.startDate <= window.to && e.endDate >= window.from);
  }
  return sortEvents(result, filters.sort ?? 'upcoming');
}

export function getRelatedEvents(event: EventRecord, all: EventRecord[], limit = 3): EventRecord[] {
  const today = todayIST();
  const scored = all
    .filter((e) => e.id !== event.id && !isEventExpired(e, today))
    .map((e) => {
      let score = 0;
      if (e.category === event.category) score += 2;
      if (e.city === event.city) score += 3;
      if (e.state === event.state) score += 1;
      return { e, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || a.e.startDate.localeCompare(b.e.startDate));
  return scored.slice(0, limit).map((s) => s.e);
}

export function uniqueSorted(values: string[]): string[] {
  return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
}
