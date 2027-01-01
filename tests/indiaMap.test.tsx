import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { describe, expect, it } from 'vitest';
import IndiaEventMap from '../src/components/IndiaEventMap';
import HomePage from '../src/pages/HomePage';
import MapPage from '../src/pages/MapPage';
import {
  CITY_COORDINATES,
  INDIA_OUTLINE_PATH,
  INDIA_STATES,
  MAP_HEIGHT,
  MAP_WIDTH,
  buildMapData,
  coordinatesForCity,
  projectLatLon,
} from '../src/lib/indiaMap';
import { CITY_SUGGESTIONS } from '../src/lib/taxonomy';
import type { EventRecord } from '../src/types/event';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function loadPublished(): EventRecord[] {
  const dir = resolve(ROOT, 'src/data/events');
  return readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .map((name) => JSON.parse(readFileSync(resolve(dir, name), 'utf8')) as EventRecord);
}

describe('India event map', () => {
  const events = loadPublished();

  it('has all Indian states and union territories with a projection aligned to the viewBox', () => {
    expect(MAP_WIDTH).toBe(612);
    expect(MAP_HEIGHT).toBe(696);
    expect(INDIA_STATES.length).toBe(36);
    for (const id of ['jk', 'ar', 'an', 'ld', 'tg', 'dl', 'tn', 'gj']) {
      expect(INDIA_STATES.some((state) => state.id === id), `missing ${id}`).toBe(true);
    }
    expect(INDIA_OUTLINE_PATH.startsWith('M')).toBe(true);
    expect(INDIA_OUTLINE_PATH.endsWith('z')).toBe(true);
    expect(INDIA_OUTLINE_PATH.split('l').length).toBeGreaterThan(100);
    for (const [lat, lon] of [[35.5, 77.8], [8.1, 77.5], [28.6, 68.2], [28.0, 97.0]]) {
      const { x, y } = projectLatLon(lat, lon);
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(MAP_WIDTH);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(MAP_HEIGHT);
    }
    for (const city of ['delhi', 'mumbai', 'bengaluru', 'chennai', 'srinagar', 'kolkata']) {
      const coords = coordinatesForCity(city)!;
      const { x, y } = projectLatLon(coords.lat, coords.lon);
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(MAP_WIDTH);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(MAP_HEIGHT);
    }
  });

  it('has coordinates for every suggested city and every published event city', () => {
    for (const city of CITY_SUGGESTIONS) {
      if (city === 'Online') continue;
      expect(coordinatesForCity(city), `missing coordinates for ${city}`).toBeDefined();
    }
    expect(Object.keys(CITY_COORDINATES).length).toBeGreaterThan(55);
    for (const event of events) {
      expect(coordinatesForCity(event.city), `missing coordinates for ${event.city}`).toBeDefined();
    }
  });

  it('pins every published event on the map', () => {
    const data = buildMapData(events);
    expect(data.totalEvents).toBe(events.length);
    expect(data.mappedEvents).toBe(events.length);
    expect(data.points.reduce((sum, p) => sum + p.count, 0)).toBe(events.length);
    expect(data.points.length).toBe(new Set(events.map((e) => e.city.toLowerCase())).size);
    for (const point of data.points) {
      expect(point.x).toBeGreaterThan(0);
      expect(point.x).toBeLessThan(MAP_WIDTH);
      expect(point.y).toBeGreaterThan(0);
      expect(point.y).toBeLessThan(MAP_HEIGHT);
    }
  });

  it('keeps nearby city markers separated', () => {
    const data = buildMapData(events);
    for (let i = 0; i < data.points.length; i++) {
      for (let j = i + 1; j < data.points.length; j++) {
        const dist = Math.hypot(data.points[i].x - data.points[j].x, data.points[i].y - data.points[j].y);
        expect(dist, `${data.points[i].name} and ${data.points[j].name} overlap`).toBeGreaterThanOrEqual(17.5);
      }
    }
  });

  it('renders the map and all city markers without errors', () => {
    const data = buildMapData(events);
    const html = renderToStaticMarkup(
      <StaticRouter location="/map">
        <IndiaEventMap events={events} />
      </StaticRouter>,
    );
    expect(html).toContain('Map of India showing event locations');
    expect(html).toContain('Jammu and Kashmir');
    expect(html).toContain('Andaman and Nicobar Islands');
    for (const point of data.points) {
      expect(html).toContain(`${point.name}: ${point.count} event`);
    }
  });

  it('renders the compact map without the side panel', () => {
    const html = renderToStaticMarkup(
      <StaticRouter location="/">
        <IndiaEventMap events={events} compact />
      </StaticRouter>,
    );
    expect(html).toContain('Map of India showing event locations');
    expect(html).not.toContain('Selected location');
  });

  it('renders the home and map pages without runtime errors', () => {
    const home = renderToStaticMarkup(
      <StaticRouter location="/">
        <HomePage />
      </StaticRouter>,
    );
    expect(home).toContain('See where India is happening');
    expect(home).toContain('Map of India showing event locations');

    const map = renderToStaticMarkup(
      <StaticRouter location="/map">
        <MapPage />
      </StaticRouter>,
    );
    expect(map).toContain('All mapped locations');
    expect(map).toContain('Map of India showing event locations');
  });
});
