import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import EventCard from '../components/EventCard';
import {
  AlertIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  CalendarIcon,
  ClockIcon,
  FlagIcon,
  GlobeIcon,
  MapPinIcon,
  ShareIcon,
  TicketIcon,
} from '../components/Icons';
import { ALL_EVENTS, getEventById } from '../lib/events';
import {
  formatEventDates,
  formatEventTime,
  formatPrice,
  getRelatedEvents,
  isEventExpired,
} from '../lib/eventUtils';
import { categoryBySlug, categorySlug, citySlug } from '../lib/taxonomy';
import { breadcrumbJsonLd, canonicalUrl, eventJsonLd, useSeo } from '../lib/seo';
import { GITHUB_REPO_URL } from '../lib/config';
import { buildReportIssueUrl } from '../lib/submission';
import { REPO } from '../lib/config';
import NotFoundPage from './NotFoundPage';

function InfoRow({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-saffron-50 text-saffron-700">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">{label}</p>
        <div className="text-sm font-medium text-ink">{children}</div>
      </div>
    </div>
  );
}

export default function EventDetailPage() {
  const { id } = useParams();
  const event = id ? getEventById(id) : undefined;
  const [shareMsg, setShareMsg] = useState('');

  const related = useMemo(() => (event ? getRelatedEvents(event, ALL_EVENTS, 3) : []), [event]);

  const expired = event ? isEventExpired(event) : false;
  const url = event ? canonicalUrl(`/events/${event.id}`) : '';

  useSeo({
    title: event ? `${event.title} — ${event.city}, ${event.state}` : 'Event not found',
    description: event
      ? `${event.title} on ${formatEventDates(event)} at ${event.venue}, ${event.city}. ${event.description.slice(0, 140)}`
      : undefined,
    path: event ? `/events/${event.id}` : '/events',
    image: event?.imageUrl || undefined,
    type: 'article',
    jsonLd: event
      ? {
          ...eventJsonLd(event, url),
        }
      : null,
    noindex: !event,
  });

  if (!event) return <NotFoundPage />;

  const category = categoryBySlug(categorySlug(event.category));
  const mapQuery = encodeURIComponent(`${event.venue}, ${event.address || event.city}, ${event.state}, India`);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;
  const reportUrl = buildReportIssueUrl(REPO, event);

  async function onShare() {
    const shareData = { title: event!.title, text: `Check out ${event!.title} on EventRadarIndia`, url };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }
      await navigator.clipboard.writeText(url);
      setShareMsg('Link copied to clipboard');
      setTimeout(() => setShareMsg(''), 2500);
    } catch {
      setShareMsg('Copy this link: ' + url);
    }
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            breadcrumbJsonLd([
              { name: 'Home', url: canonicalUrl('/') },
              { name: 'Events', url: canonicalUrl('/events') },
              { name: event.title, url },
            ]),
          ),
        }}
      />

      <div className="container-page pt-6">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
          <Link to="/" className="hover:text-saffron-700">
            Home
          </Link>
          <span aria-hidden>/</span>
          <Link to="/events" className="hover:text-saffron-700">
            Events
          </Link>
          <span aria-hidden>/</span>
          <Link to={`/cities/${citySlug(event.city)}`} className="hover:text-saffron-700">
            {event.city}
          </Link>
          <span aria-hidden>/</span>
          <span className="truncate text-ink-soft">{event.title}</span>
        </nav>
      </div>

      {expired && (
        <div className="container-page mt-4">
          <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <AlertIcon className="mt-0.5 h-5 w-5 shrink-0" />
            <p>
              <strong>This event has ended.</strong> The details are kept for reference. The organizer may run it again —
              check their website or contact them directly.
            </p>
          </div>
        </div>
      )}

      <article className="container-page py-8">
        <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
          <div className="min-w-0">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <Link
                to={`/categories/${categorySlug(event.category)}`}
                className="rounded-full bg-saffron-50 px-3 py-1 text-xs font-semibold text-saffron-800 hover:bg-saffron-100"
              >
                {category?.emoji} {event.category}
              </Link>
              <span className="chip">{event.eventType === 'offline' ? 'In person' : event.eventType === 'hybrid' ? 'Hybrid' : 'Online'}</span>
              <span className={`chip ${event.priceType === 'free' ? '!border-green-200 !bg-green-50 !text-green-800' : ''}`}>
                {formatPrice(event)}
              </span>
              {event.featured && <span className="chip !border-saffron-200 !bg-saffron-50 !text-saffron-800">Featured</span>}
            </div>

            <h1 className="text-balance font-display text-4xl font-semibold leading-[1.08] tracking-tight text-ink sm:text-5xl">
              {event.title}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-soft">
              <span className="inline-flex items-center gap-1.5">
                <CalendarIcon className="h-4 w-4 text-saffron-600" />
                {formatEventDates(event)}
              </span>
              {formatEventTime(event) && (
                <span className="inline-flex items-center gap-1.5">
                  <ClockIcon className="h-4 w-4 text-saffron-600" />
                  {formatEventTime(event)}
                </span>
              )}
              <Link to={`/cities/${citySlug(event.city)}`} className="inline-flex items-center gap-1.5 hover:text-saffron-700">
                <MapPinIcon className="h-4 w-4 text-saffron-600" />
                {event.city}, {event.state}
              </Link>
            </div>

            <div className="mt-6 overflow-hidden rounded-3xl border border-ink/10 bg-cream shadow-card">
              {event.imageUrl ? (
                <img
                  src={event.imageUrl}
                  alt={`${event.title} banner`}
                  className="aspect-[16/9] w-full object-cover"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                />
              ) : (
                <div className="flex aspect-[16/8] items-center justify-center bg-gradient-to-br from-saffron-100 via-cream to-saffron-200 text-7xl">
                  <span aria-hidden>{category?.emoji ?? '📅'}</span>
                </div>
              )}
            </div>

            <section className="mt-8">
              <h2 className="mb-3 font-display text-2xl font-semibold text-ink">About this event</h2>
              <div className="space-y-4 text-[15px] leading-relaxed text-ink-soft">
                {event.description.split(/\n{2,}/).map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
              {event.additionalInfo && (
                <div className="mt-5 rounded-2xl border border-ink/10 bg-cream p-5 text-sm leading-relaxed text-ink-soft">
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-muted">Additional information</p>
                  {event.additionalInfo}
                </div>
              )}
            </section>

            <section className="mt-8 grid gap-5 rounded-2xl border border-ink/10 bg-white p-5 shadow-card sm:grid-cols-2">
              <div>
                <h2 className="mb-4 font-display text-xl font-semibold text-ink">Date and time</h2>
                <div className="space-y-4">
                  <InfoRow icon={<CalendarIcon className="h-4 w-4" />} label="Date">
                    {formatEventDates(event)}
                  </InfoRow>
                  {formatEventTime(event) && (
                    <InfoRow icon={<ClockIcon className="h-4 w-4" />} label="Time">
                      {formatEventTime(event)}
                    </InfoRow>
                  )}
                </div>
              </div>
              <div>
                <h2 className="mb-4 font-display text-xl font-semibold text-ink">
                  {event.eventType === 'online' ? 'Online event' : 'Venue'}
                </h2>
                <div className="space-y-4">
                  <InfoRow icon={<MapPinIcon className="h-4 w-4" />} label="Location">
                    <p>{event.venue}</p>
                    {event.address && <p className="mt-0.5 font-normal text-ink-muted">{event.address}</p>}
                    <p className="mt-0.5 font-normal text-ink-muted">
                      {event.city}, {event.state}
                    </p>
                  </InfoRow>
                  {event.eventType !== 'online' && (
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-saffron-700 hover:underline"
                    >
                      Open in Google Maps <ArrowUpRightIcon className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </div>
            </section>

            <section className="mt-8 rounded-2xl border border-ink/10 bg-white p-5 shadow-card">
              <h2 className="mb-3 font-display text-xl font-semibold text-ink">Organizer</h2>
              <p className="text-sm font-semibold text-ink">{event.organizer}</p>
              {event.organizerWebsite && (
                <a
                  href={event.organizerWebsite}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-saffron-700 hover:underline"
                >
                  <GlobeIcon className="h-4 w-4" /> Organizer website
                </a>
              )}
              <p className="mt-3 text-xs text-ink-muted">
                Event details are submitted by the community. Verify the date, venue and ticket details with the organizer
                before you go.
              </p>
            </section>
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-3xl border border-ink/10 bg-white p-5 shadow-lift sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Price</p>
              <p className="mt-1 font-display text-3xl font-semibold text-ink">{formatPrice(event)}</p>
              {event.priceType === 'paid' && event.price == null && (
                <p className="mt-1 text-xs text-ink-muted">See the registration page for ticket prices.</p>
              )}

              <dl className="mt-5 space-y-3 border-t border-ink/10 pt-5 text-sm">
                <div className="flex items-start gap-2.5">
                  <CalendarIcon className="mt-0.5 h-4 w-4 shrink-0 text-saffron-600" />
                  <div>
                    <dt className="sr-only">Date</dt>
                    <dd className="font-medium text-ink">{formatEventDates(event)}</dd>
                    {formatEventTime(event) && <dd className="text-ink-muted">{formatEventTime(event)}</dd>}
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-saffron-600" />
                  <div>
                    <dt className="sr-only">Location</dt>
                    <dd className="font-medium text-ink">{event.venue}</dd>
                    <dd className="text-ink-muted">
                      {event.city}, {event.state}
                    </dd>
                  </div>
                </div>
              </dl>

              <div className="mt-6 space-y-3">
                {expired ? (
                  <span className="btn w-full cursor-not-allowed bg-ink/10 text-ink-muted">This event has ended</span>
                ) : event.registrationUrl ? (
                  <a
                    href={event.registrationUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="btn-primary w-full py-3 text-base"
                  >
                    <TicketIcon className="h-5 w-5" />
                    {event.priceType === 'free' ? 'Register for free' : 'Register or book tickets'}
                    <ArrowUpRightIcon className="h-4 w-4" />
                  </a>
                ) : (
                  <div className="rounded-2xl border border-ink/10 bg-cream px-4 py-3 text-center text-sm text-ink-soft">
                    Contact the organizer for registration details.
                  </div>
                )}
                <button type="button" onClick={onShare} className="btn-outline w-full">
                  <ShareIcon className="h-4 w-4" />
                  Share event
                </button>
                {shareMsg && <p className="text-center text-xs font-medium text-saffron-700">{shareMsg}</p>}
                {event.registrationUrl && (
                  <p className="text-center text-[11px] leading-relaxed text-ink-muted">
                    Registration happens on the organizer&apos;s website. EventRadarIndia does not sell tickets.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-ink/10 bg-cream p-4 text-xs leading-relaxed text-ink-muted">
              <p className="flex items-center gap-1.5 font-semibold text-ink-soft">
                <AlertIcon className="h-4 w-4 text-saffron-600" /> Community disclaimer
              </p>
              <p className="mt-1.5">
                Details are submitted by the community. Verify all information with the organizer. Found a problem?
              </p>
              <a
                href={reportUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="mt-2 inline-flex items-center gap-1.5 font-semibold text-saffron-700 hover:underline"
              >
                <FlagIcon className="h-3.5 w-3.5" /> Report this event
              </a>
            </div>
          </aside>
        </div>

        {related.length > 0 && (
          <section className="mt-16 border-t border-ink/10 pt-10">
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <p className="eyebrow mb-1.5">You may also like</p>
                <h2 className="font-display text-3xl font-semibold text-ink">Related events</h2>
              </div>
              <Link
                to={`/cities/${citySlug(event.city)}`}
                className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-saffron-700 hover:underline"
              >
                More in {event.city} <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((e) => (
                <EventCard key={e.id} event={e} compact />
              ))}
            </div>
          </section>
        )}

        <p className="mt-10 text-xs text-ink-muted">
          Found an error or suspicious event?{' '}
          <a href={`${GITHUB_REPO_URL}/issues`} target="_blank" rel="noreferrer noopener" className="font-medium text-saffron-700 hover:underline">
            Report it on GitHub
          </a>
          .
        </p>
      </article>
    </>
  );
}
