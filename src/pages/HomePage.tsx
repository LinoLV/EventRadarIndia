import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import EventCard from '../components/EventCard';
import IndiaEventMap from '../components/IndiaEventMap';
import { SectionHeading } from '../components/Section';
import { ArrowRightIcon, SearchIcon, MapPinIcon } from '../components/Icons';
import { ALL_EVENTS, getCitySummaries } from '../lib/events';
import { getUpcomingEvents } from '../lib/eventUtils';
import { CATEGORIES, POPULAR_CITIES } from '../lib/taxonomy';
import { useSeo } from '../lib/seo';

export default function HomePage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');

  const upcoming = useMemo(() => getUpcomingEvents(ALL_EVENTS), []);
  const cities = useMemo(() => getCitySummaries(upcoming), [upcoming]);
  const trending = useMemo(() => {
    const featured = upcoming.filter((e) => e.featured);
    const rest = upcoming.filter((e) => !e.featured);
    return [...featured, ...rest].slice(0, 3);
  }, [upcoming]);
  const latest = useMemo(() => upcoming.slice(0, 8), [upcoming]);

  useSeo({
    title: "EventRadarIndia — Discover What's Happening Across India",
    path: '/',
    description:
      'Discover events across India: music, festivals, tech meetups, workshops, food fairs and more. Free to browse. Submit your own event in two minutes without an account.',
  });

  function onSearch(e: FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (city) params.set('city', city);
    navigate(`/events${params.size ? `?${params.toString()}` : ''}`);
  }

  const cityOptions = POPULAR_CITIES.map((c) => c.name);
  const categoryCounts = new Map<string, number>();
  for (const e of upcoming) categoryCounts.set(e.category, (categoryCounts.get(e.category) ?? 0) + 1);

  return (
    <>
      <section className="relative overflow-hidden border-b border-ink/10 bg-cream">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-saffron-200/70 blur-3xl" />
          <div className="absolute -right-24 top-10 h-80 w-80 rounded-full bg-amber-100 blur-3xl" />
          <div
            className="absolute inset-0 opacity-[0.35]"
            style={{
              backgroundImage: 'radial-gradient(rgba(23,20,18,0.14) 1px, transparent 1px)',
              backgroundSize: '22px 22px',
              maskImage: 'linear-gradient(to bottom, black, transparent 75%)',
              WebkitMaskImage: 'linear-gradient(to bottom, black, transparent 75%)',
            }}
          />
        </div>

        <div className="container-page relative py-14 sm:py-20 lg:py-24">
          <div className="max-w-3xl">
            <p className="animate-fade-up eyebrow flex items-center gap-2">
              <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-saffron-500" />
              Community-powered · Every corner of India
            </p>
            <h1 className="animate-fade-up delay-1 mt-4 text-balance font-display text-[2.6rem] font-semibold leading-[1.04] tracking-tight text-ink sm:text-6xl lg:text-[4.4rem]">
              Discover What&apos;s Happening{' '}
              <span className="relative inline-block italic text-saffron-600">
                Across India.
                <svg
                  className="absolute -bottom-2 left-0 h-3 w-full text-saffron-400"
                  viewBox="0 0 300 12"
                  preserveAspectRatio="none"
                  aria-hidden
                >
                  <path d="M2 9c60-6 120-6 180-3s80 3 116-2" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </span>
            </h1>
            <p className="animate-fade-up delay-2 mt-6 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
              India is happening. Find your next experience. From music festivals in Mumbai to tech meetups in
              Bengaluru and puja pandals in Kolkata — discover real events submitted and verified by the community.
            </p>
          </div>

          <form
            onSubmit={onSearch}
            className="animate-fade-up delay-3 relative mt-8 max-w-4xl rounded-2xl border border-ink/10 bg-white p-2.5 shadow-lift sm:mt-10"
            role="search"
            aria-label="Search events"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <label className="flex flex-1 items-center gap-2.5 rounded-xl bg-cream px-4 py-3 focus-within:ring-2 focus-within:ring-saffron-500/30">
                <SearchIcon className="h-5 w-5 shrink-0 text-saffron-600" />
                <span className="sr-only">Search events</span>
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search concerts, workshops, summits..."
                  className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted/70"
                />
              </label>
              <label className="flex items-center gap-2 rounded-xl bg-cream px-4 py-3 sm:w-48">
                <MapPinIcon className="h-4 w-4 shrink-0 text-saffron-600" />
                <span className="sr-only">City</span>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full bg-transparent text-sm text-ink outline-none"
                >
                  <option value="">All cities</option>
                  {cityOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit" className="btn-primary h-[46px] px-7">
                Search
                <ArrowRightIcon className="h-4 w-4" />
              </button>
            </div>
          </form>

          <div className="animate-fade-up delay-3 mt-6 flex flex-wrap items-center gap-3">
            <Link to="/submit" className="btn-dark">
              Submit Event
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
            <span className="text-sm text-ink-muted">Free. No account. Reviewed before publishing.</span>
          </div>

          <dl className="mt-10 grid max-w-2xl grid-cols-2 gap-6 sm:grid-cols-4">
            {[
              { label: 'Upcoming events', value: upcoming.length },
              { label: 'Cities', value: cities.length },
              { label: 'Categories', value: CATEGORIES.length },
              { label: 'For visitors', value: '₹0' },
            ].map((stat) => (
              <div key={stat.label}>
                <dt className="text-xs font-medium uppercase tracking-wide text-ink-muted">{stat.label}</dt>
                <dd className="mt-1 font-display text-3xl font-semibold text-ink">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="container-page py-14 sm:py-20">
        <SectionHeading
          eyebrow="Trending now"
          title="Events people are talking about"
          description="Featured and soonest upcoming events, picked from community submissions."
          to="/events"
          linkLabel="Explore all events"
        />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {trending.map((event) => (
            <EventCard key={event.id} event={event} compact />
          ))}
        </div>
        {trending.length === 0 && (
          <p className="rounded-2xl border border-dashed border-ink/15 p-8 text-center text-sm text-ink-muted">
            No upcoming events yet. Be the first to <Link to="/submit" className="font-semibold text-saffron-700">submit an event</Link>.
          </p>
        )}
      </section>

      <section className="border-y border-ink/10 bg-cream py-14 sm:py-20">
        <div className="container-page">
          <SectionHeading
            eyebrow="Browse by category"
            title="Find your kind of gathering"
            description="Twelve categories, from classical concerts to startup pitch nights."
            to="/categories"
            linkLabel="All categories"
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                to={`/categories/${cat.slug}`}
                className="group flex items-center gap-3 rounded-2xl border border-ink/10 bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:border-saffron-400 hover:shadow-card"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-saffron-50 text-xl transition group-hover:bg-saffron-100" aria-hidden>
                  {cat.emoji}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-ink">{cat.name}</span>
                  <span className="text-xs text-ink-muted">
                    {categoryCounts.get(cat.name) ?? 0} upcoming
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-14 sm:py-20">
        <SectionHeading
          eyebrow="Explore by city"
          title="What's happening near you"
          description="From metro stages to small-town gatherings. Every Indian city is welcome."
          to="/cities"
          linkLabel="All cities"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {POPULAR_CITIES.map((c) => {
            const count = cities.find((s) => s.slug === c.slug)?.count ?? 0;
            return (
              <Link
                key={c.slug}
                to={`/cities/${c.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-ink/10 bg-gradient-to-br from-white to-cream p-5 transition duration-200 hover:-translate-y-0.5 hover:border-saffron-400 hover:shadow-card"
              >
                <span className="flex items-center justify-between">
                  <span className="font-display text-xl font-semibold text-ink group-hover:text-saffron-700">{c.name}</span>
                  <MapPinIcon className="h-4 w-4 text-saffron-500" />
                </span>
                <span className="mt-4 text-xs text-ink-muted">
                  {count} upcoming event{count === 1 ? '' : 's'}
                </span>
              </Link>
            );
          })}
          <Link
            to="/cities"
            className="group flex flex-col justify-between rounded-2xl bg-ink p-5 text-white transition duration-200 hover:-translate-y-0.5 hover:bg-ink-soft"
          >
            <span className="font-display text-xl font-semibold">Other Indian cities</span>
            <span className="mt-4 inline-flex items-center gap-1 text-xs text-white/70">
              View all cities <ArrowRightIcon className="h-3.5 w-3.5" />
            </span>
          </Link>
        </div>
      </section>

      <section className="border-t border-ink/10 bg-cream py-14 sm:py-20">
        <div className="container-page">
          <SectionHeading
            eyebrow="Events on the map"
            title="See where India is happening"
            description="Every pin marks a city with published events. Open the map to explore each location."
            to="/map"
            linkLabel="Open interactive map"
          />
          <IndiaEventMap events={ALL_EVENTS} compact />
        </div>
      </section>

      <section className="border-t border-ink/10 py-14 sm:py-20">
        <div className="container-page">
          <SectionHeading
            eyebrow="Upcoming events"
            title="Next on the calendar"
            description="Events in date order. Filter by city, category, date, price and more."
            to="/events"
            linkLabel="Open event explorer"
          />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {latest.map((event) => (
              <EventCard key={event.id} event={event} compact />
            ))}
          </div>
          <div className="mt-8 text-center">
            <Link to="/events" className="btn-outline">
              Browse all upcoming events
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="container-page py-14 sm:py-20">
        <div className="relative overflow-hidden rounded-3xl bg-ink px-6 py-12 text-white sm:px-12 sm:py-16">
          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-saffron-500/40 blur-3xl" aria-hidden />
          <div className="relative max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-saffron-400">Hosting something?</p>
            <h2 className="mt-3 font-display text-3xl font-semibold leading-tight sm:text-5xl">
              Submitting an event takes under two minutes.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-white/70 sm:text-base">
              No account. No login. No GitHub needed. Fill one form and a moderator reviews your event. Approved events
              go live on EventRadarIndia for free.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/submit" className="btn-primary px-7 py-3">
                Submit an Event
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <Link to="/guidelines" className="btn border border-white/20 text-white hover:bg-white/10">
                Read community guidelines
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
