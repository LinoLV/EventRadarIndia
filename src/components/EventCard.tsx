import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { EventRecord } from '../types/event';
import { isEventExpired, formatEventDates, formatPrice } from '../lib/eventUtils';
import { categoryBySlug, citySlug } from '../lib/taxonomy';
import { ArrowRightIcon, CalendarIcon, MapPinIcon } from './Icons';

function EventImage({ event }: { event: EventRecord }) {
  const [failed, setFailed] = useState(false);
  const category = categoryBySlug(categorySlugFor(event.category));

  if (!event.imageUrl || failed) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-saffron-100 via-cream to-saffron-200 text-5xl">
        <span aria-hidden>{category?.emoji ?? '📅'}</span>
      </div>
    );
  }
  return (
    <img
      src={event.imageUrl}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
    />
  );
}

function categorySlugFor(name: string): string {
  return name.toLowerCase().replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export default function EventCard({ event, compact = false }: { event: EventRecord; compact?: boolean }) {
  const expired = isEventExpired(event);
  const date = new Date(`${event.startDate}T00:00:00Z`);
  const day = date.getUTCDate();
  const month = date.toLocaleString('en-IN', { month: 'short', timeZone: 'UTC' });

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift">
      <Link to={`/events/${event.id}`} className="relative block aspect-[16/10] overflow-hidden bg-cream">
        <EventImage event={event} />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/35 via-transparent to-transparent opacity-70" />
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-sm backdrop-blur">
          {event.category}
        </span>
        <span className="absolute right-3 top-3 flex flex-col items-center rounded-xl bg-white/95 px-2.5 py-1 text-center leading-none shadow-sm backdrop-blur">
          <span className="text-base font-bold text-ink">{day}</span>
          <span className="text-[10px] font-semibold uppercase tracking-wide text-saffron-700">{month}</span>
        </span>
        {expired && (
          <span className="absolute bottom-3 left-3 rounded-full bg-ink/85 px-2.5 py-1 text-[11px] font-semibold text-white">
            Event ended
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1">
            <CalendarIcon className="h-3.5 w-3.5 text-saffron-600" />
            {formatEventDates(event)}
          </span>
        </div>

        <h3 className="mb-2 font-display text-xl font-semibold leading-snug text-ink">
          <Link to={`/events/${event.id}`} className="hover:text-saffron-700">
            {event.title}
          </Link>
        </h3>

        {!compact && <p className="mb-3 line-clamp-2 text-sm leading-relaxed text-ink-muted">{event.description}</p>}

        <div className="mt-auto space-y-2 text-sm text-ink-soft">
          <div className="flex items-start gap-1.5">
            <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-saffron-600" />
            <span className="line-clamp-1">
              {event.venue}, {event.city}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-ink/10 pt-3">
            <span
              className={`text-xs font-semibold ${event.priceType === 'free' ? 'text-green-700' : 'text-ink'}`}
            >
              {formatPrice(event)}
            </span>
            <span className="chip">{event.eventType === 'online' ? 'Online' : event.eventType === 'hybrid' ? 'Hybrid' : 'In person'}</span>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <Link
            to={`/events/${event.id}`}
            className="group/btn inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-saffron-600"
          >
            View Details
            <ArrowRightIcon className="h-3.5 w-3.5 transition group-hover/btn:translate-x-0.5" />
          </Link>
          <Link
            to={`/cities/${citySlug(event.city)}`}
            className="text-xs font-medium text-ink-muted hover:text-saffron-700"
          >
            {event.city}
          </Link>
        </div>
      </div>
    </article>
  );
}
