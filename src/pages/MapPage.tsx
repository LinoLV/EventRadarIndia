import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import IndiaEventMap from '../components/IndiaEventMap';
import { PageHero, SectionHeading } from '../components/Section';
import { ALL_EVENTS } from '../lib/events';
import { useSeo } from '../lib/seo';
import { getUpcomingEvents } from '../lib/eventUtils';
import { buildMapData } from '../lib/indiaMap';

export default function MapPage() {
  const upcoming = useMemo(() => getUpcomingEvents(ALL_EVENTS), []);
  const mapData = useMemo(() => buildMapData(ALL_EVENTS), []);

  useSeo({
    title: 'Event Map of India — See Every Event on the Map',
    description:
      'Explore events across India on an interactive map. Pick a city marker to see upcoming concerts, festivals, workshops and meetups near you.',
    path: '/map',
  });

  return (
    <>
      <PageHero eyebrow="Events on the map" title="Discover India, one event at a time">
        Every marked city has events on the radar. Select a pin to see what&apos;s happening there, or browse all{' '}
        <Link to="/events" className="font-semibold text-saffron-700 underline decoration-saffron-300 underline-offset-4">
          upcoming events
        </Link>
        .
      </PageHero>

      <section className="container-page py-10 sm:py-14">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Interactive map</p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-ink sm:text-3xl">
              {upcoming.length} upcoming events across {mapData.points.length} cities
            </h2>
          </div>
          <Link to="/events" className="btn-outline">
            Browse all events
          </Link>
        </div>
        <IndiaEventMap events={ALL_EVENTS} />
      </section>

      <section className="border-t border-ink/10 bg-cream py-12 sm:py-16">
        <div className="container-page">
          <SectionHeading
            eyebrow="City index"
            title="All mapped locations"
            description="Every city with published events, sorted by number of events."
            to="/cities"
            linkLabel="See all cities"
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {mapData.points.map((point) => (
              <Link
                key={point.slug}
                to={`/cities/${point.slug}`}
                className="flex items-center justify-between rounded-2xl border border-ink/10 bg-white p-4 transition hover:-translate-y-0.5 hover:border-saffron-400 hover:shadow-card"
              >
                <div>
                  <span className="block font-semibold text-ink">{point.name}</span>
                  <span className="text-xs text-ink-muted">{point.state}</span>
                </div>
                <span className="rounded-full bg-saffron-50 px-2.5 py-1 text-xs font-semibold text-saffron-700">
                  {point.count} event{point.count === 1 ? '' : 's'}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
