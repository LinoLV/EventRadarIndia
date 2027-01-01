import type { EventRecord } from '../types/event';
import { INDIA_STATES } from './indiaMapShapes';
import { citySlug } from './taxonomy';

export { INDIA_STATES };
export type { IndiaStateShape } from './indiaMapShapes';

export const MAP_WIDTH = 612;
export const MAP_HEIGHT = 696;

export function projectLatLon(lat: number, lon: number): { x: number; y: number } {
  return {
    x: +(20.92812 * lon + 0.02728 * lat - 1426.78462).toFixed(1),
    y: +(-0.22761 * lon - 22.32262 * lat + 867.00804).toFixed(1),
  };
}

export const INDIA_OUTLINE_PATH = INDIA_STATES.map((state) => state.path).join(' ');

export interface Coordinates {
  lat: number;
  lon: number;
}

export const CITY_COORDINATES: Record<string, Coordinates> = {
  ahmedabad: { lat: 23.0225, lon: 72.5714 },
  agra: { lat: 27.1767, lon: 78.0081 },
  ajmer: { lat: 26.4499, lon: 74.6399 },
  amritsar: { lat: 31.634, lon: 74.8723 },
  aurangabad: { lat: 19.7515, lon: 75.7139 },
  bengaluru: { lat: 12.9716, lon: 77.5946 },
  bhopal: { lat: 23.2599, lon: 77.4126 },
  bhubaneswar: { lat: 20.2961, lon: 85.8245 },
  chandigarh: { lat: 30.7333, lon: 76.7794 },
  chennai: { lat: 13.0827, lon: 80.2707 },
  coimbatore: { lat: 11.0168, lon: 76.9558 },
  cuttack: { lat: 20.4625, lon: 85.883 },
  delhi: { lat: 28.6139, lon: 77.209 },
  dehradun: { lat: 30.3165, lon: 78.0322 },
  dharamshala: { lat: 32.219, lon: 76.3234 },
  faridabad: { lat: 28.4089, lon: 77.3178 },
  ghaziabad: { lat: 28.6692, lon: 77.4538 },
  goa: { lat: 15.4909, lon: 73.8278 },
  gurugram: { lat: 28.4595, lon: 77.0266 },
  guwahati: { lat: 26.1445, lon: 91.7362 },
  gwalior: { lat: 26.2183, lon: 78.1828 },
  hyderabad: { lat: 17.385, lon: 78.4867 },
  indore: { lat: 22.7196, lon: 75.8577 },
  jabalpur: { lat: 23.1815, lon: 79.9864 },
  jaipur: { lat: 26.9124, lon: 75.7873 },
  jaisalmer: { lat: 26.9157, lon: 70.9083 },
  jammu: { lat: 32.7266, lon: 74.857 },
  jodhpur: { lat: 26.2389, lon: 73.0243 },
  kanpur: { lat: 26.4499, lon: 80.3319 },
  kochi: { lat: 9.9312, lon: 76.2673 },
  kolkata: { lat: 22.5726, lon: 88.3639 },
  lucknow: { lat: 26.8467, lon: 80.9462 },
  ludhiana: { lat: 30.901, lon: 75.8573 },
  madurai: { lat: 9.9252, lon: 78.1198 },
  mangaluru: { lat: 12.9141, lon: 74.856 },
  mumbai: { lat: 19.076, lon: 72.8777 },
  mysuru: { lat: 12.2958, lon: 76.6394 },
  nagpur: { lat: 21.1458, lon: 79.0882 },
  nashik: { lat: 19.9975, lon: 73.7898 },
  noida: { lat: 28.5355, lon: 77.391 },
  patna: { lat: 25.5941, lon: 85.1376 },
  pondicherry: { lat: 11.9416, lon: 79.8083 },
  pune: { lat: 18.5204, lon: 73.8567 },
  prayagraj: { lat: 25.4358, lon: 81.8463 },
  raipur: { lat: 21.2514, lon: 81.6296 },
  rajkot: { lat: 22.3039, lon: 70.8022 },
  ranchi: { lat: 23.3441, lon: 85.3096 },
  shillong: { lat: 25.5788, lon: 91.8933 },
  shimla: { lat: 31.1048, lon: 77.1734 },
  siliguri: { lat: 26.7271, lon: 88.3953 },
  srinagar: { lat: 34.0837, lon: 74.7973 },
  surat: { lat: 21.1702, lon: 72.8311 },
  thiruvananthapuram: { lat: 8.5241, lon: 76.9366 },
  thrissur: { lat: 10.5276, lon: 76.2144 },
  tiruchirappalli: { lat: 10.7905, lon: 78.7047 },
  udaipur: { lat: 24.5854, lon: 73.7125 },
  vadodara: { lat: 22.3072, lon: 73.1812 },
  varanasi: { lat: 25.3176, lon: 82.9739 },
  vijayawada: { lat: 16.5062, lon: 80.648 },
  visakhapatnam: { lat: 17.6868, lon: 83.2185 },
};

const ALIASES: Record<string, string> = {
  'new-delhi': 'delhi',
  bangalore: 'bengaluru',
  trivandrum: 'thiruvananthapuram',
  puducherry: 'pondicherry',
  panaji: 'goa',
  baroda: 'vadodara',
  mysore: 'mysuru',
};

export function coordinatesForCity(city: string): Coordinates | undefined {
  const slug = citySlug(city);
  return CITY_COORDINATES[ALIASES[slug] || slug];
}

export interface MapPoint {
  slug: string;
  name: string;
  state: string;
  x: number;
  y: number;
  count: number;
  events: EventRecord[];
}

export interface MapData {
  points: MapPoint[];
  totalEvents: number;
  mappedEvents: number;
}

export function buildMapData(events: EventRecord[]): MapData {
  const grouped = new Map<string, MapPoint>();
  let mappedEvents = 0;

  for (const event of events) {
    const coords = coordinatesForCity(event.city);
    if (!coords) continue;
    const slug = citySlug(event.city);
    const existing = grouped.get(slug);
    if (existing) {
      existing.count += 1;
      existing.events.push(event);
    } else {
      const { x, y } = projectLatLon(coords.lat, coords.lon);
      grouped.set(slug, {
        slug,
        name: event.city,
        state: event.state,
        x,
        y,
        count: 1,
        events: [event],
      });
    }
    mappedEvents += 1;
  }

  const points = Array.from(grouped.values()).sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name),
  );

  for (let pass = 0; pass < 12; pass++) {
    let moved = false;
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const a = points[i];
        const b = points[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minDist = 18;
        if (dist >= minDist) continue;
        const ux = dist > 0.01 ? dx / dist : 1;
        const uy = dist > 0.01 ? dy / dist : 0;
        const shift = (minDist - dist) / 2;
        a.x = +Math.max(10, Math.min(MAP_WIDTH - 10, a.x - ux * shift)).toFixed(1);
        a.y = +Math.max(10, Math.min(MAP_HEIGHT - 10, a.y - uy * shift)).toFixed(1);
        b.x = +Math.max(10, Math.min(MAP_WIDTH - 10, b.x + ux * shift)).toFixed(1);
        b.y = +Math.max(10, Math.min(MAP_HEIGHT - 10, b.y + uy * shift)).toFixed(1);
        moved = true;
      }
    }
    if (!moved) break;
  }

  return { points, totalEvents: events.length, mappedEvents };
}
