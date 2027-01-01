import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import EventCard from '../components/EventCard';
import { PageHero } from '../components/Section';
import { CloseIcon, SearchIcon, SlidersIcon } from '../components/Icons';
import { ALL_EVENTS, getCitySummaries, getStateSummaries } from '../lib/events';
import {
  dateWindow,
  filterEvents,
  type DateRangeFilter,
  type PriceFilter,
  type SortOption,
  type TypeFilter,
} from '../lib/eventUtils';
import { CATEGORIES, citySlug } from '../lib/taxonomy';
import { todayIST } from '../lib/validation';
import { useSeo } from '../lib/seo';

const DATE_OPTIONS: { value: DateRangeFilter; label: string }[] = [
  { value: 'all', label: 'Any date' },
  { value: 'today', label: 'Today' },
  { value: 'weekend', label: 'This weekend' },
  { value: 'week', label: 'Next 7 days' },
  { value: 'month', label: 'Next 30 days' },
];

const PRICE_OPTIONS: { value: PriceFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'free', label: 'Free only' },
  { value: 'paid', label: 'Paid' },
];

const TYPE_OPTIONS: { value: TypeFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'offline', label: 'In person' },
  { value: 'online', label: 'Online' },
  { value: 'hybrid', label: 'Hybrid' },
];

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'upcoming', label: 'Upcoming date' },
  { value: 'newest', label: 'Recently added' },
  { value: 'title', label: 'Title (A to Z)' },
];

export default function EventsPage() {
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const query = params.get('q') ?? '';
  const city = params.get('city') ?? '';
  const state = params.get('state') ?? '';
  const category = params.get('category') ?? '';
  const dateRange = (params.get('date') as DateRangeFilter) || 'all';
  const price = (params.get('price') as PriceFilter) || 'all';
  const type = (params.get('type') as TypeFilter) || 'all';
  const sort = (params.get('sort') as SortOption) || 'upcoming';

  const today = todayIST();
  const cities = useMemo(() => getCitySummaries(ALL_EVENTS), []);
  const states = useMemo(() => getStateSummaries(ALL_EVENTS), []);

  const results = useMemo(
    () =>
      filterEvents(
        ALL_EVENTS,
        {
          query,
          city,
          state,
          category,
          dateRange: DATE_OPTIONS.some((o) => o.value === dateRange) ? dateRange : 'all',
          price,
          type,
          sort: SORT_OPTIONS.some((o) => o.value === sort) ? sort : 'upcoming',
        },
        { today },
      ),
    [query, city, state, category, dateRange, price, type, sort, today],
  );

  const hasFilters = Boolean(query || city || state || category || dateRange !== 'all' || price !== 'all' || type !== 'all');

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (!value || value === 'all' || (key === 'sort' && value === 'upcoming')) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  }

  function clearAll() {
    setParams(new URLSearchParams(), { replace: true });
  }

  const dateLabel = DATE_OPTIONS.find((o) => o.value === dateRange)?.label;
  const window = dateWindow(dateRange, today);

  const title = city
    ? `Events in ${cities.find((c) => c.slug === city.toLowerCase())?.name ?? city}`
    : category
      ? `${category} Events in India`
      : 'Explore Events in India';

  useSeo({
    title: `${title} — Find Upcoming Events | EventRadarIndia`,
    description: `Browse ${results.length} upcoming events${city ? ` in ${city}` : ' across India'}${
      category ? ` in ${category}` : ''
    }. Filter by city, state, category, date and price.`,
    path: '/events',
  });

  const filterPanel = (
    <div className="space-y-6">
      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">Category</h3>
        <div className="space-y-1">
          <FilterRadio name="category" checked={category === ''} onChange={() => update('category', '')} label="All categories" />
          {CATEGORIES.map((c) => (
            <FilterRadio
              key={c.slug}
              name="category"
              checked={category === c.name}
              onChange={() => update('category', c.name)}
              label={`${c.emoji}  ${c.name}`}
            />
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">Date</h3>
        <div className="space-y-1">
          {DATE_OPTIONS.map((o) => (
            <FilterRadio
              key={o.value}
              name="date"
              checked={dateRange === o.value}
              onChange={() => update('date', o.value)}
              label={o.label}
            />
          ))}
        </div>
        {window && (
          <p className="mt-2 text-xs text-ink-muted">
            Showing events between {window.from} and {window.to} (IST).
          </p>
        )}
      </div>

      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">Price</h3>
        <div className="flex flex-wrap gap-2">
          {PRICE_OPTIONS.map((o) => (
            <button
              key={o.value}
              type="button"
              onClick={() => update('price', o.value)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                price === o.value ? 'bg-ink text-white' : 'border border-ink/10 bg-white text-ink-soft hover:border-saffron-400'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">Event type</h3>
        <div className="flex flex-wrap gap-2">
          {TYPE_OPTIONS.map((o) => (
            <button
              key={o.value}
              type="button"
              onClick={() => update('type', o.value)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                type === o.value ? 'bg-ink text-white' : 'border border-ink/10 bg-white text-ink-soft hover:border-saffron-400'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">City</h3>
        <select value={city} onChange={(e) => update('city', e.target.value)} className="field-input">
          <option value="">All cities</option>
          {cities.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name} ({c.count})
            </option>
          ))}
          {city && !cities.some((c) => c.slug === city) && <option value={city}>{city}</option>}
        </select>
      </div>

      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">State</h3>
        <select value={state} onChange={(e) => update('state', e.target.value)} className="field-input">
          <option value="">All states</option>
          {states.map((s) => (
            <option key={s.name} value={s.name}>
              {s.name} ({s.count})
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  return (
    <>
      <PageHero eyebrow="Event explorer" title="Explore every event in India">
        Search by title or description, then narrow by city, state, category, date, price and event type.
      </PageHero>

      <section className="container-page py-8 sm:py-10">
        <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center">
          <label className="flex flex-1 items-center gap-2.5 rounded-xl border border-ink/15 bg-white px-4 py-3 shadow-sm focus-within:border-saffron-500 focus-within:ring-2 focus-within:ring-saffron-500/25">
            <SearchIcon className="h-5 w-5 shrink-0 text-saffron-600" />
            <span className="sr-only">Search events</span>
            <input
              type="search"
              value={query}
              onChange={(e) => update('q', e.target.value)}
              placeholder="Search events by title or description..."
              className="w-full bg-transparent text-sm outline-none placeholder:text-ink-muted/70"
            />
            {query && (
              <button type="button" onClick={() => update('q', '')} aria-label="Clear search" className="text-ink-muted hover:text-ink">
                <CloseIcon className="h-4 w-4" />
              </button>
            )}
          </label>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              className="btn-outline lg:hidden"
              aria-expanded={filtersOpen}
            >
              <SlidersIcon className="h-4 w-4" />
              Filters
            </button>
            <label className="flex items-center gap-2 text-sm text-ink-muted">
              <span className="hidden sm:inline">Sort</span>
              <select
                value={sort}
                onChange={(e) => update('sort', e.target.value)}
                className="rounded-xl border border-ink/15 bg-white px-3 py-2.5 text-sm shadow-sm focus:border-saffron-500 focus:outline-none"
                aria-label="Sort events"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
          <aside className={`${filtersOpen ? 'block' : 'hidden'} lg:block`} aria-label="Filters">
            <div className="rounded-2xl border border-ink/10 bg-white p-5 shadow-card lg:sticky lg:top-24">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold">Filters</h2>
                {hasFilters && (
                  <button type="button" onClick={clearAll} className="text-xs font-semibold text-saffron-700 hover:underline">
                    Clear all
                  </button>
                )}
              </div>
              {filterPanel}
            </div>
          </aside>

          <div>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-ink-muted">
                <strong className="font-semibold text-ink">{results.length}</strong> upcoming event
                {results.length === 1 ? '' : 's'} found
                {dateLabel && dateRange !== 'all' ? ` · ${dateLabel}` : ''}
              </p>
              {hasFilters && (
                <div className="flex flex-wrap gap-2">
                  {query && <ActiveChip label={`“${query}”`} onRemove={() => update('q', '')} />}
                  {city && <ActiveChip label={cities.find((c) => c.slug === city)?.name ?? city} onRemove={() => update('city', '')} />}
                  {state && <ActiveChip label={state} onRemove={() => update('state', '')} />}
                  {category && <ActiveChip label={category} onRemove={() => update('category', '')} />}
                  {dateRange !== 'all' && <ActiveChip label={dateLabel ?? dateRange} onRemove={() => update('date', 'all')} />}
                  {price !== 'all' && <ActiveChip label={price === 'free' ? 'Free only' : 'Paid'} onRemove={() => update('price', 'all')} />}
                  {type !== 'all' && <ActiveChip label={type === 'offline' ? 'In person' : type} onRemove={() => update('type', 'all')} />}
                </div>
              )}
            </div>

            {results.length > 0 ? (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {results.map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-ink/15 bg-cream p-10 text-center">
                <p className="font-display text-2xl font-semibold text-ink">No events match these filters</p>
                <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
                  Try a different city, a wider date range, or clear the filters. Know about an event that should be
                  here?
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <button type="button" onClick={clearAll} className="btn-outline">
                    Clear filters
                  </button>
                  <Link to="/submit" className="btn-primary">
                    Submit an event
                  </Link>
                </div>
              </div>
            )}

            <p className="mt-8 text-xs leading-relaxed text-ink-muted">
              Past events are hidden automatically. City links like{' '}
              <Link className="font-medium text-saffron-700 hover:underline" to={`/cities/${citySlug('Bengaluru')}`}>
                Bengaluru
              </Link>{' '}
              open city landing pages.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}

function FilterRadio({
  name,
  checked,
  onChange,
  label,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm text-ink-soft transition hover:bg-cream">
      <input type="radio" name={name} checked={checked} onChange={onChange} className="h-4 w-4 accent-saffron-600" />
      <span className="truncate">{label}</span>
    </label>
  );
}

function ActiveChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <button
      type="button"
      onClick={onRemove}
      className="inline-flex items-center gap-1 rounded-full bg-saffron-50 px-3 py-1 text-xs font-semibold text-saffron-800 hover:bg-saffron-100"
      aria-label={`Remove filter ${label}`}
    >
      {label}
      <CloseIcon className="h-3 w-3" />
    </button>
  );
}
