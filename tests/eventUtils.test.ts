import { describe, expect, it } from 'vitest';
import type { EventRecord } from '../src/types/event';
import {
  dateWindow,
  filterEvents,
  formatEventDates,
  formatEventTime,
  formatPrice,
  getRelatedEvents,
  isEventExpired,
  searchEvents,
  sortEvents,
} from '../src/lib/eventUtils';

const TODAY = '2027-01-01';

function ev(overrides: Partial<EventRecord> & { id: string }): EventRecord {
  return {
    title: 'Test Event',
    description: 'A description for testing filters and search behaviour in EventRadarIndia.',
    category: 'Technology & Startups',
    city: 'Bengaluru',
    state: 'Karnataka',
    venue: 'Some Venue',
    address: 'Some Address',
    startDate: '2027-02-10',
    endDate: '2027-02-10',
    timezone: 'Asia/Kolkata',
    eventType: 'offline',
    priceType: 'free',
    price: null,
    registrationUrl: 'https://example.com/register',
    imageUrl: '',
    organizer: 'Test Organizer',
    status: 'approved',
    submittedAt: '2026-12-01T10:00:00Z',
    ...overrides,
  };
}

const EVENTS: EventRecord[] = [
  ev({ id: 'today-free', title: 'New Year Tech Meetup', city: 'Bengaluru', state: 'Karnataka', startDate: '2027-01-01', endDate: '2027-01-01', category: 'Technology & Startups', priceType: 'free', eventType: 'offline' }),
  ev({ id: 'weekend-online', title: 'Online AI Workshop', city: 'Hyderabad', state: 'Telangana', startDate: '2027-01-02', endDate: '2027-01-02', category: 'Technology & Startups', priceType: 'paid', price: 499, eventType: 'online', description: 'Learn machine learning and artificial intelligence basics.' }),
  ev({ id: 'next-week', title: 'Mumbai Indie Concert', city: 'Mumbai', state: 'Maharashtra', startDate: '2027-01-05', endDate: '2027-01-05', category: 'Music & Concerts', priceType: 'paid', price: 999 }),
  ev({ id: 'next-month', title: 'Kochi Food Carnival', city: 'Kochi', state: 'Kerala', startDate: '2027-01-25', endDate: '2027-01-27', category: 'Food & Drink', priceType: 'free', eventType: 'offline' }),
  ev({ id: 'multi-day-span', title: 'Delhi Design Summit', city: 'Delhi', state: 'Delhi', startDate: '2027-01-30', endDate: '2027-02-02', category: 'Conferences', priceType: 'paid', price: 3500, eventType: 'hybrid' }),
  ev({ id: 'expired', title: 'Old Year Party', city: 'Bengaluru', state: 'Karnataka', startDate: '2026-12-30', endDate: '2026-12-31', category: 'Festivals' }),
];

describe('expiry', () => {
  it('treats events whose end date is before today as expired', () => {
    expect(isEventExpired(EVENTS[5], TODAY)).toBe(true);
    expect(isEventExpired(EVENTS[0], TODAY)).toBe(false);
    expect(isEventExpired(ev({ id: 'x', startDate: '2026-12-31', endDate: '2027-01-01' }), TODAY)).toBe(false);
  });

  it('hides expired events by default and shows them with includeExpired', () => {
    expect(filterEvents(EVENTS, {}, { today: TODAY }).some((e) => e.id === 'expired')).toBe(false);
    expect(filterEvents(EVENTS, {}, { today: TODAY, includeExpired: true }).some((e) => e.id === 'expired')).toBe(true);
  });
});

describe('filtering', () => {
  it('filters by city, state and category', () => {
    expect(filterEvents(EVENTS, { city: 'bengaluru' }, { today: TODAY }).map((e) => e.id)).toEqual(['today-free']);
    expect(filterEvents(EVENTS, { city: 'Kochi' }, { today: TODAY }).map((e) => e.id)).toEqual(['next-month']);
    expect(filterEvents(EVENTS, { state: 'Kerala' }, { today: TODAY }).map((e) => e.id)).toEqual(['next-month']);
    expect(filterEvents(EVENTS, { category: 'Music & Concerts' }, { today: TODAY }).map((e) => e.id)).toEqual(['next-week']);
  });

  it('filters free and paid events', () => {
    expect(filterEvents(EVENTS, { price: 'free' }, { today: TODAY }).map((e) => e.id)).toEqual(['today-free', 'next-month']);
    expect(filterEvents(EVENTS, { price: 'paid' }, { today: TODAY }).map((e) => e.id)).toEqual([
      'weekend-online',
      'next-week',
      'multi-day-span',
    ]);
  });

  it('filters online, offline and hybrid events', () => {
    expect(filterEvents(EVENTS, { type: 'online' }, { today: TODAY }).map((e) => e.id)).toEqual(['weekend-online']);
    expect(filterEvents(EVENTS, { type: 'hybrid' }, { today: TODAY }).map((e) => e.id)).toEqual(['multi-day-span']);
    const offline = filterEvents(EVENTS, { type: 'offline' }, { today: TODAY }).map((e) => e.id);
    expect(offline).toEqual(['today-free', 'next-week', 'next-month']);
  });

  it('filters by date range and includes events that overlap the range', () => {
    expect(dateWindow('all', TODAY)).toBeNull();
    expect(dateWindow('today', TODAY)).toEqual({ from: '2027-01-01', to: '2027-01-01' });
    expect(dateWindow('weekend', TODAY)).toEqual({ from: '2027-01-02', to: '2027-01-03' });
    expect(dateWindow('week', TODAY)).toEqual({ from: '2027-01-01', to: '2027-01-07' });
    expect(dateWindow('month', TODAY)).toEqual({ from: '2027-01-01', to: '2027-01-30' });

    expect(filterEvents(EVENTS, { dateRange: 'today' }, { today: TODAY }).map((e) => e.id)).toEqual(['today-free']);
    expect(filterEvents(EVENTS, { dateRange: 'weekend' }, { today: TODAY }).map((e) => e.id)).toEqual(['weekend-online']);
    expect(filterEvents(EVENTS, { dateRange: 'week' }, { today: TODAY }).map((e) => e.id)).toEqual([
      'today-free',
      'weekend-online',
      'next-week',
    ]);
    expect(filterEvents(EVENTS, { dateRange: 'month' }, { today: TODAY }).map((e) => e.id)).toEqual([
      'today-free',
      'weekend-online',
      'next-week',
      'next-month',
      'multi-day-span',
    ]);
  });

  it('computes the weekend when today is a Saturday or Sunday', () => {
    expect(dateWindow('weekend', '2027-01-02')).toEqual({ from: '2027-01-02', to: '2027-01-03' });
    expect(dateWindow('weekend', '2027-01-03')).toEqual({ from: '2027-01-02', to: '2027-01-03' });
  });

  it('combines filters and sorts by upcoming date', () => {
    const res = filterEvents(
      EVENTS,
      { city: 'Delhi', price: 'paid', type: 'hybrid', dateRange: 'month', sort: 'upcoming' },
      { today: TODAY },
    );
    expect(res.map((e) => e.id)).toEqual(['multi-day-span']);
  });
});

describe('search', () => {
  it('searches title and description, ignoring case', () => {
    expect(searchEvents(EVENTS, 'carnival').map((e) => e.id)).toEqual(['next-month']);
    expect(searchEvents(EVENTS, 'MACHINE LEARNING').map((e) => e.id)).toEqual(['weekend-online']);
    expect(searchEvents(EVENTS, 'summit').map((e) => e.id)).toEqual(['multi-day-span']);
  });

  it('matches all words across fields and returns all events for an empty query', () => {
    expect(searchEvents(EVENTS, 'kochi food').map((e) => e.id)).toEqual(['next-month']);
    expect(searchEvents(EVENTS, 'mumbai dance').length).toBe(0);
    expect(searchEvents(EVENTS, '')).toHaveLength(EVENTS.length);
    expect(searchEvents(EVENTS, '   ')).toHaveLength(EVENTS.length);
  });

  it('search inside filterEvents respects other filters', () => {
    expect(filterEvents(EVENTS, { query: 'tech', city: 'Bengaluru' }, { today: TODAY }).map((e) => e.id)).toEqual([
      'today-free',
    ]);
  });

  it('handles special characters safely', () => {
    expect(searchEvents(EVENTS, '<script>alert(1)</script>')).toHaveLength(0);
    expect(searchEvents(EVENTS, '.*')).toHaveLength(0);
  });
});

describe('sorting', () => {
  it('sorts by upcoming date, newest and title', () => {
    const upcoming = sortEvents(EVENTS, 'upcoming').map((e) => e.id);
    expect(upcoming[0]).toBe('expired');
    const newest = sortEvents(
      [ev({ id: 'a', submittedAt: '2026-12-01T00:00:00Z' }), ev({ id: 'b', submittedAt: '2026-12-20T00:00:00Z' })],
      'newest',
    ).map((e) => e.id);
    expect(newest).toEqual(['b', 'a']);
    const byTitle = sortEvents([ev({ id: 'z', title: 'Zebra' }), ev({ id: 'a', title: 'Apple' })], 'title').map((e) => e.id);
    expect(byTitle).toEqual(['a', 'z']);
  });

  it('does not mutate the input array', () => {
    const copy = [...EVENTS];
    sortEvents(EVENTS, 'title');
    expect(EVENTS).toEqual(copy);
  });
});

describe('formatting', () => {
  it('formats single-day and multi-day dates', () => {
    expect(formatEventDates({ startDate: '2027-02-15', endDate: '2027-02-15' })).toBe('Mon, 15 Feb 2027');
    expect(formatEventDates({ startDate: '2027-02-05', endDate: '2027-02-07' })).toBe('5–Sun, 7 Feb 2027');
    expect(formatEventDates({ startDate: '2027-01-30', endDate: '2027-02-02' })).toBe('Sat, 30 Jan 2027 – Tue, 2 Feb 2027');
  });

  it('formats times and prices', () => {
    expect(formatEventTime({ startTime: '10:00', endTime: '18:00' })).toBe('10:00 AM – 6:00 PM IST');
    expect(formatEventTime({ startTime: '00:05' })).toBe('12:05 AM IST');
    expect(formatEventTime({ startTime: '12:00' })).toBe('12:00 PM IST');
    expect(formatEventTime({})).toBe('');
    expect(formatPrice({ priceType: 'free', price: null })).toBe('Free');
    expect(formatPrice({ priceType: 'paid', price: 1500 })).toBe('From ₹1,500');
    expect(formatPrice({ priceType: 'paid', price: null })).toBe('Paid');
  });
});

describe('related events', () => {
  it('prefers the same city and category and never includes expired or the event itself', () => {
    const all = [
      ...EVENTS,
      ev({ id: 'same-city-same-category', city: 'Bengaluru', category: 'Technology & Startups', startDate: '2027-03-01', endDate: '2027-03-01' }),
      ev({ id: 'same-state-other-category', city: 'Mysuru', state: 'Karnataka', category: 'Festivals', startDate: '2027-03-02', endDate: '2027-03-02' }),
      ev({ id: 'other-city-same-category', city: 'Pune', state: 'Maharashtra', category: 'Technology & Startups', startDate: '2027-03-03', endDate: '2027-03-03' }),
    ];
    const base = all.find((e) => e.id === 'today-free')!;
    const related = getRelatedEvents(base, all, 3).map((e) => e.id);
    expect(related).toEqual(['same-city-same-category', 'weekend-online', 'other-city-same-category']);
    expect(related).not.toContain('expired');
    expect(related).not.toContain('today-free');
  });
});
