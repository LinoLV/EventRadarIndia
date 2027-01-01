import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import EventCard from '../components/EventCard';
import { PageHero } from '../components/Section';
import { ALL_EVENTS } from '../lib/events';
import { filterEvents } from '../lib/eventUtils';
import { CATEGORIES, categoryBySlug } from '../lib/taxonomy';
import { breadcrumbJsonLd, canonicalUrl, useSeo } from '../lib/seo';
import NotFoundPage from './NotFoundPage';

export default function CategoryPage() {
  const { slug = '' } = useParams();
  const category = categoryBySlug(slug);
  const events = useMemo(
    () => (category ? filterEvents(ALL_EVENTS, { category: category.name }) : []),
    [category],
  );

  useSeo({
    title: category ? `${category.name} Events in India — Upcoming Events` : 'Category not found',
    description: category
      ? `Find upcoming ${category.name.toLowerCase()} events across India. ${category.blurb} Community-submitted and reviewed before publishing.`
      : undefined,
    path: category ? `/categories/${category.slug}` : '/categories',
    jsonLd: category
      ? breadcrumbJsonLd([
          { name: 'Home', url: canonicalUrl('/') },
          { name: 'Categories', url: canonicalUrl('/categories') },
          { name: category.name, url: canonicalUrl(`/categories/${category.slug}`) },
        ])
      : null,
    noindex: !category,
  });

  if (!category) return <NotFoundPage />;

  return (
    <>
      <PageHero eyebrow={`Category · ${category.emoji} ${category.name}`} title={`${category.name} events in India`}>
        <p>
          {category.blurb} {events.length} upcoming event{events.length === 1 ? '' : 's'} right now.
        </p>
      </PageHero>

      <section className="container-page py-8 sm:py-12">
        {events.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {events.map((event) => (
              <EventCard key={event.id} event={event} compact />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-ink/15 bg-cream p-10 text-center">
            <p className="font-display text-2xl font-semibold text-ink">No upcoming {category.name} events yet</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
              Know about one? Submit it and help the community discover it.
            </p>
            <Link to="/submit" className="btn-primary mt-5">
              Submit an event
            </Link>
          </div>
        )}

        <div className="mt-10 flex flex-wrap gap-2">
          {CATEGORIES.filter((c) => c.slug !== category.slug).map((c) => (
            <Link key={c.slug} to={`/categories/${c.slug}`} className="chip hover:border-saffron-400 hover:text-saffron-700">
              {c.emoji} {c.name}
            </Link>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link to={`/events?category=${encodeURIComponent(category.name)}`} className="btn-outline">
            Open in event explorer
          </Link>
          <Link to="/categories" className="btn-ghost">
            All categories
          </Link>
        </div>
      </section>
    </>
  );
}
