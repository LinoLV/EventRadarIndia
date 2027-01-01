import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import EventCard from '../components/EventCard';
import { PageHero } from '../components/Section';
import { ALL_EVENTS, getCityBySlug } from '../lib/events';
import { filterEvents, getUpcomingEvents } from '../lib/eventUtils';
import { CATEGORIES, citySlug, titleCaseSlug } from '../lib/taxonomy';
import { breadcrumbJsonLd, canonicalUrl, useSeo } from '../lib/seo';

export default function CityPage() {
  const { slug = '' } = useParams();
  const cityInfo = getCityBySlug(slug, getUpcomingEvents(ALL_EVENTS));
  const cityName = cityInfo?.name ?? getCityBySlug(slug, ALL_EVENTS)?.name ?? titleCaseSlug(slug);

  const events = useMemo(() => filterEvents(ALL_EVENTS, { city: slug }), [slug]);
  const categories = useMemo(() => {
    const present = new Set(events.map((e) => e.category));
    return CATEGORIES.filter((c) => present.has(c.name));
  }, [events]);

  const path = `/cities/${citySlug(slug)}`;

  useSeo({
    title: `Events in ${cityName} — Upcoming Events, Festivals and Meetups`,
    description: `Find upcoming events in ${cityName}: music, festivals, tech meetups, workshops, food fairs and more. Free community listings on EventRadarIndia.`,
    path,
    jsonLd: breadcrumbJsonLd([
      { name: 'Home', url: canonicalUrl('/') },
      { name: 'Cities', url: canonicalUrl('/cities') },
      { name: cityName, url: canonicalUrl(path) },
    ]),
  });

  return (
    <>
      <PageHero eyebrow={cityInfo?.state ? `${cityName} · ${cityInfo.state}` : 'City guide'} title={`Events in ${cityName}`}>
        <p>
          {events.length > 0
            ? `${events.length} upcoming event${events.length === 1 ? '' : 's'} in ${cityName}.`
            : `No upcoming events in ${cityName} yet.`}{' '}
          Browse by category or add your own event.
        </p>
      </PageHero>

      <section className="container-page py-8 sm:py-12">
        {categories.length > 0 && (
          <div className="mb-8 flex flex-wrap gap-2">
            {categories.map((c) => (
              <Link key={c.slug} to={`/categories/${c.slug}`} className="chip hover:border-saffron-400 hover:text-saffron-700">
                {c.emoji} {c.name}
              </Link>
            ))}
          </div>
        )}

        {events.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {events.map((event) => (
              <EventCard key={event.id} event={event} compact />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-ink/15 bg-cream p-10 text-center">
            <p className="font-display text-2xl font-semibold text-ink">No events in {cityName} yet</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
              Know about a festival, meetup or workshop happening in {cityName}? Add it in under two minutes.
            </p>
            <Link to="/submit" className="btn-primary mt-5">
              Submit an event in {cityName}
            </Link>
          </div>
        )}

        <div className="mt-10 flex flex-wrap gap-3">
          <Link to={`/events?city=${encodeURIComponent(slug)}`} className="btn-outline">
            Open {cityName} in the event explorer
          </Link>
          <Link to="/cities" className="btn-ghost">
            All cities
          </Link>
        </div>
      </section>
    </>
  );
}
