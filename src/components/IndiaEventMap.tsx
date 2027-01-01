import { useMemo, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import type { EventRecord } from '../types/event';
import { formatEventDates } from '../lib/eventUtils';
import { INDIA_STATES, MAP_HEIGHT, MAP_WIDTH, buildMapData } from '../lib/indiaMap';
import { ArrowRightIcon, MapPinIcon } from './Icons';

interface IndiaEventMapProps {
  events: EventRecord[];
  compact?: boolean;
}

export default function IndiaEventMap({ events, compact = false }: IndiaEventMapProps) {
  const { points, totalEvents, mappedEvents } = useMemo(() => buildMapData(events), [events]);
  const [selectedSlug, setSelectedSlug] = useState<string | undefined>(points[0]?.slug);

  const selected = points.find((p) => p.slug === selectedSlug) ?? points[0];
  const unmapped = totalEvents - mappedEvents;

  function onMarkerKeyDown(e: KeyboardEvent<SVGGElement>, slug: string) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setSelectedSlug(slug);
    }
  }

  return (
    <div className={compact ? 'space-y-4' : 'grid gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(300px,1fr)]'}>
      <div className="relative overflow-hidden rounded-3xl border border-ink/10 bg-gradient-to-b from-saffron-50/70 via-cream to-white p-3 shadow-card sm:p-5">
        <svg
          viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          className={`h-auto w-full${compact ? ' max-h-[460px]' : ''}`}
          role="group"
          aria-label="Map of India showing event locations"
        >
          <defs>
            <linearGradient id="india-map-land" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fff4e2" />
              <stop offset="100%" stopColor="#ffe3bd" />
            </linearGradient>
            <filter id="india-map-shadow" x="-10%" y="-10%" width="120%" height="120%">
              <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#9a3412" floodOpacity="0.12" />
            </filter>
          </defs>

          <g stroke="#ea580c" strokeOpacity="0.08" strokeWidth="1" strokeDasharray="4 6">
            {[120, 220, 320, 420, 520, 620].map((y) => (
              <line key={`lat-${y}`} x1="0" y1={y} x2={MAP_WIDTH} y2={y} />
            ))}
            {[100, 200, 300, 400, 500].map((x) => (
              <line key={`lon-${x}`} x1={x} y1="0" x2={x} y2={MAP_HEIGHT} />
            ))}
          </g>

          <g
            fill="#c2410c"
            fillOpacity="0.28"
            fontSize="11"
            fontWeight="600"
            letterSpacing="3"
            className="select-none"
          >
            <text x="20" y="520" transform="rotate(-50 20 520)">ARABIAN SEA</text>
            <text x="355" y="500" transform="rotate(30 355 500)">BAY OF BENGAL</text>
            <text x="260" y="675" letterSpacing="4">INDIAN OCEAN</text>
          </g>

          <g filter="url(#india-map-shadow)">
            {INDIA_STATES.map((state) => (
              <path
                key={state.id}
                d={state.path}
                fill="url(#india-map-land)"
                stroke="#c2410c"
                strokeOpacity="0.48"
                strokeWidth="1.1"
                strokeLinejoin="round"
              >
                <title>{state.name}</title>
              </path>
            ))}
          </g>

          {points.map((point) => {
            const isSelected = selected?.slug === point.slug;
            const radius = Math.min(7 + point.count * 1.8, 18);
            return (
              <g
                key={point.slug}
                role="button"
                tabIndex={0}
                aria-label={`${point.name}: ${point.count} event${point.count === 1 ? '' : 's'}`}
                aria-pressed={isSelected}
                className="cursor-pointer outline-none"
                onClick={() => setSelectedSlug(point.slug)}
                onMouseEnter={() => setSelectedSlug(point.slug)}
                onFocus={() => setSelectedSlug(point.slug)}
                onKeyDown={(e) => onMarkerKeyDown(e, point.slug)}
              >
                <title>{`${point.name}, ${point.state} — ${point.count} event${point.count === 1 ? '' : 's'}`}</title>
                <circle cx={point.x} cy={point.y} r={radius + (isSelected ? 9 : 5)} fill="#f97316" fillOpacity={isSelected ? 0.28 : 0.14} />
                {isSelected && (
                  <circle cx={point.x} cy={point.y} r={radius + 4} fill="none" stroke="#ea580c" strokeWidth="1.5" strokeOpacity="0.7" />
                )}
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={radius}
                  fill={isSelected ? '#9a3412' : '#ea580c'}
                  stroke="#ffffff"
                  strokeWidth="2.2"
                />
                {point.count > 1 && (
                  <text
                    x={point.x}
                    y={point.y + 3.5}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="700"
                    fill="#ffffff"
                    className="pointer-events-none select-none"
                  >
                    {point.count}
                  </text>
                )}
                {!compact && isSelected && (
                  <text
                    x={point.x}
                    y={point.y - radius - 12}
                    textAnchor="middle"
                    fontSize="13"
                    fontWeight="700"
                    fill="#171412"
                    stroke="#ffffff"
                    strokeWidth="4"
                    paintOrder="stroke"
                    className="pointer-events-none select-none"
                  >
                    {point.name}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-2">
            <span className="inline-block h-3 w-3 rounded-full bg-saffron-600 ring-2 ring-saffron-200" />
            {mappedEvents} event{mappedEvents === 1 ? '' : 's'} pinned across {points.length} cit{points.length === 1 ? 'y' : 'ies'}
          </span>
          {!compact && unmapped > 0 && <span>{unmapped} event{unmapped === 1 ? '' : 's'} without a mapped location</span>}
        </div>
      </div>

      {!compact && selected && (
        <div className="flex flex-col rounded-3xl border border-ink/10 bg-white p-5 shadow-card sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="eyebrow">Selected location</p>
              <h3 className="mt-1 font-display text-2xl font-semibold text-ink">{selected.name}</h3>
              <p className="mt-0.5 text-sm text-ink-muted">{selected.state}</p>
            </div>
            <span className="rounded-full bg-saffron-50 px-3 py-1 text-xs font-semibold text-saffron-700">
              {selected.count} event{selected.count === 1 ? '' : 's'}
            </span>
          </div>

          <Link
            to={`/cities/${selected.slug}`}
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-saffron-700 hover:text-saffron-800"
          >
            <MapPinIcon className="h-4 w-4" />
            View all events in {selected.name}
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </Link>

          <ul className="mt-4 max-h-[380px] space-y-2.5 overflow-y-auto pr-1">
            {selected.events.map((event) => (
              <li key={event.id}>
                <Link
                  to={`/events/${event.id}`}
                  className="block rounded-2xl border border-ink/10 bg-cream/70 p-3.5 transition hover:border-saffron-400 hover:bg-saffron-50/40"
                >
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-saffron-700">
                    {event.category}
                  </span>
                  <span className="mt-1 block text-sm font-semibold leading-snug text-ink">{event.title}</span>
                  <span className="mt-1.5 block text-xs text-ink-muted">{formatEventDates(event)}</span>
                </Link>
              </li>
            ))}
          </ul>

          {points.length > 1 && (
            <div className="mt-5 border-t border-ink/10 pt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">Jump to a city</p>
              <div className="flex flex-wrap gap-1.5">
                {points.map((point) => (
                  <button
                    key={point.slug}
                    type="button"
                    onClick={() => setSelectedSlug(point.slug)}
                    className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                      selected.slug === point.slug
                        ? 'bg-saffron-600 text-white'
                        : 'border border-ink/10 bg-cream text-ink-soft hover:border-saffron-400'
                    }`}
                  >
                    {point.name} ({point.count})
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
