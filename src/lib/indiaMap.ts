import type { EventRecord } from '../types/event';
import { citySlug } from './taxonomy';

export const MAP_WIDTH = 600;
export const MAP_HEIGHT = 610;

export function projectLatLon(lat: number, lon: number): { x: number; y: number } {
  return {
    x: +(30 + (lon - 68) * 18).toFixed(1),
    y: +(30 + (36 - lat) * 19.4).toFixed(1),
  };
}

export const INDIA_OUTLINE_PATH =
  'M207.1 39.8 L226.4 62.6 L224.6 78.4 L231.8 88.3 L231.2 98.2 L218.3 95.6 L223.3 117 L241 129.3 L266 142.8 L254.6 151.6 L247.6 169.8 L265 177.1 L282 186.6 L305.5 197.5 L330.2 200 L340.5 209.9 L354.4 211.8 L376.1 216.3 L391.1 216 L393.1 208.3 L390.8 196 L392.2 187.6 L403.1 183.5 L404.7 198.8 L405 202.7 L421.4 210 L432.7 207 L447.9 208.3 L462.6 207.7 L463.9 195.8 L456.5 189.6 L471.1 187.2 L487.4 172.8 L508.2 160.4 L523.3 165.2 L536.1 157 L544.6 169.1 L538.5 177.2 L557.9 180.1 L559.2 187.5 L552.9 191 L554.4 203 L541.5 199.5 L518.2 212.9 L518.8 224 L508.9 240.2 L507.9 249.7 L499.9 265.7 L485.9 261.3 L485.2 281.4 L481.1 288 L483 296.2 L474.1 300.8 L464.6 270 L459.7 270.1 L456.7 282.5 L446.9 272.4 L452.4 261.4 L460.5 260.3 L468.8 243.9 L458.4 240.5 L441.7 240.8 L424.6 238.2 L423 224.7 L414.4 223.7 L400.1 215.3 L393.8 228.5 L406.8 238.8 L395.5 246 L391.5 253.1 L402.6 258.3 L399.5 270 L405.8 284.5 L408.6 300.5 L406 307.6 L393.8 307.4 L371.6 311.4 L372.6 326 L363 337.5 L337.1 350.5 L316.9 373.3 L303.4 385.6 L285.5 398.3 L285.4 407.2 L276.5 412 L260.3 418.9 L251.8 420 L246.5 434.8 L250.2 460 L251.2 476.1 L243.5 494.5 L243.4 527.5 L234.1 528.4 L225.9 543.2 L231.4 549.6 L215 555.1 L208.9 568.3 L201.7 573.9 L184.7 555.8 L176.3 528.6 L169.4 509 L163.1 499.8 L153.6 481.2 L149.1 456.9 L146 444.8 L129.6 418.2 L122.2 380.6 L116.8 355.8 L116.8 332.3 L113.3 314.1 L87.2 325.7 L74.5 323.4 L51 299.9 L59.6 292.9 L54.3 285.2 L33.2 268.8 L45.2 255.8 L84.8 255.9 L81.2 239.2 L71.1 229.4 L69 214.5 L57.3 205.7 L77.1 185.4 L98 186.9 L116.8 166.5 L128.1 146.9 L145.6 127.4 L145.3 113.6 L160.7 102.3 L146.1 92.8 L139.9 79.6 L133.5 62.6 L142.3 54.3 L169.6 59 L189.7 56.1 L207.1 39.8 Z';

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
  return { points, totalEvents: events.length, mappedEvents };
}
