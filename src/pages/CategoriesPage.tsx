import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PageHero, SectionHeading } from '../components/Section';
import { ALL_EVENTS } from '../lib/events';
import { getUpcomingEvents } from '../lib/eventUtils';
import { CATEGORIES } from '../lib/taxonomy';
import { useSeo } from '../lib/seo';

export default function CategoriesPage() {
  const upcoming = useMemo(() => getUpcomingEvents(ALL_EVENTS), []);
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of upcoming) map.set(e.category, (map.get(e.category) ?? 0) + 1);
    return map;
  }, [upcoming]);

  useSeo({
    title: 'Event Categories — Music, Festivals, Tech, Workshops and More',
    description:
      'Browse events in India by category: music and concerts, festivals, technology and startups, conferences, workshops, art and culture, food and drink, sports, education, business and networking, entertainment, community events.',
    path: '/categories',
  });

  return (
    <>
      <PageHero eyebrow="Browse by category" title="Every kind of event, in one place">
        Choose a category to see upcoming events from across India, or filter further inside the event explorer.
      </PageHero>

      <section className="container-page py-10 sm:py-14">
        <SectionHeading eyebrow="All categories" title="Pick an interest" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              to={`/categories/${cat.slug}`}
              className="group flex items-start gap-4 rounded-2xl border border-ink/10 bg-white p-5 transition hover:-translate-y-0.5 hover:border-saffron-400 hover:shadow-card"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-saffron-50 text-2xl" aria-hidden>
                {cat.emoji}
              </span>
              <span>
                <span className="block font-display text-xl font-semibold text-ink group-hover:text-saffron-700">
                  {cat.name}
                </span>
                <span className="mt-1 block text-sm text-ink-muted">{cat.blurb}</span>
                <span className="mt-2 block text-xs font-semibold text-saffron-700">
                  {counts.get(cat.name) ?? 0} upcoming event{(counts.get(cat.name) ?? 0) === 1 ? '' : 's'}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
