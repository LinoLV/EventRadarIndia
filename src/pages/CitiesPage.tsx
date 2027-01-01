import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PageHero, SectionHeading } from '../components/Section';
import { MapPinIcon } from '../components/Icons';
import { ALL_EVENTS, getCitySummaries } from '../lib/events';
import { getUpcomingEvents } from '../lib/eventUtils';
import { POPULAR_CITIES } from '../lib/taxonomy';
import { useSeo } from '../lib/seo';

export default function CitiesPage() {
  const upcoming = useMemo(() => getUpcomingEvents(ALL_EVENTS), []);
  const summaries = useMemo(() => getCitySummaries(upcoming), [upcoming]);
  const otherCities = summaries.filter((c) => !POPULAR_CITIES.some((p) => p.slug === c.slug));

  useSeo({
    title: 'Events by City in India — Find Events Near You',
    description:
      'Browse events by city across India: Mumbai, Delhi, Bengaluru, Chennai, Hyderabad, Kochi, Kolkata, Pune, Jaipur, Ahmedabad, Goa and more.',
    path: '/cities',
  });

  return (
    <>
      <PageHero eyebrow="Explore by city" title="Events in Indian cities">
        Pick a city to see concerts, festivals, meetups, workshops and more. Don&apos;t see your city? Submit an event
        and put it on the radar.
      </PageHero>

      <section className="container-page py-10 sm:py-14">
        <SectionHeading eyebrow="Popular cities" title="Start with a major city" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {POPULAR_CITIES.map((c) => {
            const count = summaries.find((s) => s.slug === c.slug)?.count ?? 0;
            return (
              <Link
                key={c.slug}
                to={`/cities/${c.slug}`}
                className="group rounded-2xl border border-ink/10 bg-gradient-to-br from-white to-cream p-5 transition hover:-translate-y-0.5 hover:border-saffron-400 hover:shadow-card"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-ink group-hover:text-saffron-700">{c.name}</h2>
                    <p className="text-xs text-ink-muted">{c.state}</p>
                  </div>
                  <MapPinIcon className="h-4 w-4 shrink-0 text-saffron-500" />
                </div>
                <p className="mt-4 text-xs font-semibold text-saffron-700">
                  {count} upcoming event{count === 1 ? '' : 's'}
                </p>
              </Link>
            );
          })}
        </div>

        <div className="mt-14">
          <SectionHeading
            eyebrow="Everywhere else"
            title="More Indian cities"
            description="Every city with a published event is listed here. New cities appear as the community submits events."
          />
          {otherCities.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {otherCities.map((c) => (
                <Link key={c.slug} to={`/cities/${c.slug}`} className="chip hover:border-saffron-400 hover:text-saffron-700">
                  {c.name}, {c.state} · {c.count}
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-ink-muted">No events in other cities yet. Be the first to add one!</p>
          )}
        </div>

        <div className="mt-12 rounded-2xl border border-dashed border-ink/15 bg-cream p-6 text-center">
          <p className="font-display text-2xl font-semibold text-ink">Your city is missing?</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
            Anyone can add an event from any Indian city, town or village. No account needed.
          </p>
          <Link to="/submit" className="btn-primary mt-4">
            Submit an event
          </Link>
        </div>
      </section>
    </>
  );
}
