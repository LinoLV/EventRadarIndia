import { describe, expect, it } from 'vitest';
import {
  buildPendingEvent,
  findDuplicates,
  generateEventId,
  isValidDateString,
  isValidEmail,
  isValidTimeString,
  isValidUrl,
  isDuplicateEvent,
  sanitizeText,
  todayIST,
  validateEventRecord,
  validateSubmission,
} from '../src/lib/validation';

const TODAY = '2027-01-01';

function raw(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    title: 'Kochi Winter Carnival',
    description: 'Three days of parades, street performances, food stalls and a floating stage by the sea.',
    category: 'Festivals',
    city: 'Kochi',
    state: 'Kerala',
    venue: 'Marine Drive Walkway',
    address: 'Marine Drive, Kochi 682031',
    startDate: '2027-02-05',
    endDate: '2027-02-07',
    startTime: '10:00',
    endTime: '22:00',
    eventType: 'offline',
    priceType: 'free',
    price: null,
    registrationUrl: 'https://example.com/kochi-carnival',
    imageUrl: 'https://example.com/banner.jpg',
    organizer: 'Kochi Cultural Forum',
    organizerWebsite: '',
    additionalInfo: '',
    submitterEmail: 'Person@Example.com',
    ...overrides,
  };
}

describe('field validators', () => {
  it('accepts only real calendar dates', () => {
    expect(isValidDateString('2027-02-28')).toBe(true);
    expect(isValidDateString('2027-02-30')).toBe(false);
    expect(isValidDateString('2028-02-29')).toBe(true);
    expect(isValidDateString('2027-13-01')).toBe(false);
    expect(isValidDateString('15/02/2027')).toBe(false);
    expect(isValidDateString('')).toBe(false);
  });

  it('validates 24-hour times', () => {
    expect(isValidTimeString('00:00')).toBe(true);
    expect(isValidTimeString('23:59')).toBe(true);
    expect(isValidTimeString('24:00')).toBe(false);
    expect(isValidTimeString('9:00')).toBe(false);
    expect(isValidTimeString('10:60')).toBe(false);
  });

  it('accepts only http(s) URLs', () => {
    expect(isValidUrl('https://example.com/events/1')).toBe(true);
    expect(isValidUrl('http://example.com')).toBe(true);
    expect(isValidUrl('javascript:alert(1)')).toBe(false);
    expect(isValidUrl('data:text/html,hi')).toBe(false);
    expect(isValidUrl('ftp://example.com/file')).toBe(false);
    expect(isValidUrl('example.com')).toBe(false);
    expect(isValidUrl('https://localhost')).toBe(false);
    expect(isValidUrl('https://example.com/has space')).toBe(false);
  });

  it('validates emails', () => {
    expect(isValidEmail('organizer@example.com')).toBe(true);
    expect(isValidEmail('not-an-email')).toBe(false);
    expect(isValidEmail('a@b')).toBe(false);
    expect(isValidEmail('')).toBe(false);
  });

  it('sanitizes text', () => {
    const cleaned = sanitizeText('  Hello\u0000 <script>alert(1)</script>   world  ', 100);
    expect(cleaned).toBe('Hello scriptalert(1)/script world');
    expect(cleaned).not.toContain('<');
    expect(sanitizeText('x'.repeat(500), 20)).toHaveLength(20);
    expect(sanitizeText(123 as unknown, 20)).toBe('');
  });

  it('computes today in IST', () => {
    expect(todayIST(new Date('2026-12-31T20:00:00Z'))).toBe('2027-01-01');
    expect(todayIST(new Date('2027-01-01T18:00:00Z'))).toBe('2027-01-01');
    expect(todayIST(new Date('2027-01-01T18:30:00Z'))).toBe('2027-01-02');
  });
});

describe('validateSubmission', () => {
  it('accepts a complete valid submission and normalizes it', () => {
    const res = validateSubmission(raw({ title: '  <b>Kochi Winter Carnival</b>  ', submitterEmail: 'Person@Example.com' }), { today: TODAY });
    expect(res.valid).toBe(true);
    expect(res.errors).toEqual({});
    expect(res.value?.title).toBe('bKochi Winter Carnival/b');
    expect(res.value?.submitterEmail).toBe('person@example.com');
    expect(res.value?.price).toBeNull();
  });

  it('rounds paid prices and rejects bad prices', () => {
    const ok = validateSubmission(raw({ priceType: 'paid', price: '499.555' }), { today: TODAY });
    expect(ok.value?.price).toBe(499.56);
    expect(validateSubmission(raw({ priceType: 'paid', price: '0' }), { today: TODAY }).errors.price).toBeTruthy();
    expect(validateSubmission(raw({ priceType: 'paid', price: '-5' }), { today: TODAY }).errors.price).toBeTruthy();
    expect(validateSubmission(raw({ priceType: 'paid', price: 'abc' }), { today: TODAY }).errors.price).toBeTruthy();
    expect(validateSubmission(raw({ priceType: 'paid', price: '' }), { today: TODAY }).valid).toBe(true);
    expect(validateSubmission(raw({ priceType: 'free', price: '-10' }), { today: TODAY }).value?.price).toBeNull();
  });

  it('reports every missing required field', () => {
    const res = validateSubmission(
      raw({
        title: '',
        description: '',
        category: '',
        city: '',
        state: '',
        venue: '',
        startDate: '',
        endDate: '',
        organizer: '',
        submitterEmail: '',
      }),
      { today: TODAY },
    );
    expect(res.valid).toBe(false);
    for (const field of [
      'title',
      'description',
      'category',
      'city',
      'state',
      'venue',
      'startDate',
      'organizer',
      'submitterEmail',
    ]) {
      expect(res.errors[field], field).toBeTruthy();
    }
  });

  it('rejects invalid and past dates', () => {
    expect(validateSubmission(raw({ startDate: '2027-02-30' }), { today: TODAY }).errors.startDate).toBeTruthy();
    expect(validateSubmission(raw({ startDate: '2026-12-31', endDate: '2027-01-01' }), { today: TODAY }).errors.startDate).toMatch(/past/);
    expect(validateSubmission(raw({ startDate: '2030-06-01' }), { today: TODAY }).errors.startDate).toBeTruthy();
    expect(validateSubmission(raw({ startDate: '2027-02-10', endDate: '2027-02-09' }), { today: TODAY }).errors.endDate).toMatch(/before/);
    expect(validateSubmission(raw({ startDate: TODAY, endDate: TODAY }), { today: TODAY }).valid).toBe(true);
    expect(validateSubmission(raw({ startDate: '2027-01-10', endDate: '2027-03-20' }), { today: TODAY }).errors.endDate).toBeTruthy();
  });

  it('defaults a missing end date to the start date', () => {
    const res = validateSubmission(raw({ startDate: '2027-03-01', endDate: '' }), { today: TODAY });
    expect(res.valid).toBe(true);
    expect(res.value?.endDate).toBe('2027-03-01');
  });

  it('validates time ranges on the same day', () => {
    expect(validateSubmission(raw({ startTime: '25:00' }), { today: TODAY }).errors.startTime).toBeTruthy();
    expect(
      validateSubmission(raw({ startDate: '2027-02-05', endDate: '2027-02-05', startTime: '18:00', endTime: '10:00' }), {
        today: TODAY,
      }).errors.endTime,
    ).toBeTruthy();
    expect(
      validateSubmission(raw({ startDate: '2027-02-05', endDate: '2027-02-06', startTime: '18:00', endTime: '10:00' }), {
        today: TODAY,
      }).valid,
    ).toBe(true);
    const res = validateSubmission(raw({ startTime: '', endTime: '' }), { today: TODAY });
    expect(res.valid).toBe(true);
    expect(res.value?.startTime).toBeUndefined();
  });

  it('treats the registration link as optional and rejects bad URLs when provided', () => {
    for (const bad of ['javascript:alert(1)', 'ftp://example.com', 'not a url']) {
      expect(validateSubmission(raw({ registrationUrl: bad }), { today: TODAY }).errors.registrationUrl, bad).toBeTruthy();
    }
    for (const empty of ['', undefined]) {
      const res = validateSubmission(raw({ registrationUrl: empty }), { today: TODAY });
      expect(res.valid).toBe(true);
      expect(res.value?.registrationUrl).toBe('');
    }
    expect(validateSubmission(raw({ imageUrl: 'javascript:alert(1)' }), { today: TODAY }).errors.imageUrl).toBeTruthy();
    expect(validateSubmission(raw({ imageUrl: '' }), { today: TODAY }).valid).toBe(true);
    expect(validateSubmission(raw({ organizerWebsite: 'nope' }), { today: TODAY }).errors.organizerWebsite).toBeTruthy();
  });

  it('allows published and pending event records without a registrationUrl', () => {
    const base: Record<string, unknown> = {
      ...raw({ registrationUrl: '' }),
      id: 'no-registration-link-test',
      timezone: 'Asia/Kolkata',
      status: 'approved',
      submittedAt: '2027-01-01T10:00:00Z',
    };
    delete base.submitterEmail;
    const res = validateEventRecord(base, { mode: 'published', today: TODAY });
    expect(res.valid).toBe(true);
    expect(res.value?.registrationUrl).toBeUndefined();
    const { json } = buildPendingEvent({ ...res.value!, submitterEmail: 'person@example.com' });
    expect(json).not.toContain('registrationUrl');
  });

  it('rejects invalid enumerations and lengths', () => {
    expect(validateSubmission(raw({ category: 'Unknown' }), { today: TODAY }).errors.category).toBeTruthy();
    expect(validateSubmission(raw({ state: 'Maharastra' }), { today: TODAY }).errors.state).toBeTruthy();
    expect(validateSubmission(raw({ eventType: 'virtual' }), { today: TODAY }).errors.eventType).toBeTruthy();
    expect(validateSubmission(raw({ priceType: 'donation' }), { today: TODAY }).errors.priceType).toBeTruthy();
    expect(validateSubmission(raw({ title: 'Hi' }), { today: TODAY }).errors.title).toBeTruthy();
    expect(validateSubmission(raw({ description: 'Too short' }), { today: TODAY }).errors.description).toBeTruthy();
    expect(validateSubmission(raw({ city: 'K' }), { today: TODAY }).errors.city).toBeTruthy();
    expect(validateSubmission(raw({ venue: 'X' }), { today: TODAY }).errors.venue).toBeTruthy();
    expect(validateSubmission(raw({ organizer: 'A' }), { today: TODAY }).errors.organizer).toBeTruthy();
    expect(validateSubmission(raw({ submitterEmail: 'bad' }), { today: TODAY }).errors.submitterEmail).toBeTruthy();
  });

  it('accepts all three event types and all supported states', () => {
    expect(validateSubmission(raw({ eventType: 'online', venue: 'Online (Zoom)' }), { today: TODAY }).valid).toBe(true);
    expect(validateSubmission(raw({ eventType: 'hybrid' }), { today: TODAY }).valid).toBe(true);
    expect(validateSubmission(raw({ state: 'Andaman and Nicobar Islands' }), { today: TODAY }).valid).toBe(true);
    expect(validateSubmission(raw({ state: 'Ladakh' }), { today: TODAY }).valid).toBe(true);
  });
});

describe('generateEventId', () => {
  it('creates a stable, URL-safe id', () => {
    const id = generateEventId('Kochi Winter Carnival', 'Kochi', '2027-02-05');
    expect(id).toBe(generateEventId('Kochi Winter Carnival', 'Kochi', '2027-02-05'));
    expect(id).toMatch(/^[a-z0-9][a-z0-9-]{2,90}$/);
    expect(id).toContain('20270205');
  });

  it('creates different ids for different events', () => {
    const a = generateEventId('Kochi Winter Carnival', 'Kochi', '2027-02-05');
    const b = generateEventId('Kochi Winter Carnival', 'Kochi', '2027-02-06');
    const c = generateEventId('Kochi Winter Carnival', 'Mumbai', '2027-02-05');
    expect(a).not.toBe(b);
    expect(a).not.toBe(c);
  });

  it('handles non-Latin titles', () => {
    const id = generateEventId('होली मिलन समारोह', 'Varanasi', '2027-03-14');
    expect(id).toMatch(/^[a-z0-9][a-z0-9-]*20270314-[a-z0-9]+$/);
    expect(id.length).toBeLessThanOrEqual(91);
  });
});

describe('buildPendingEvent', () => {
  it('builds a pending record without the submitter email', () => {
    const res = validateSubmission(raw({ priceType: 'paid', price: 250, submitterEmail: 'secret@example.com' }), {
      today: TODAY,
    });
    const { record, json } = buildPendingEvent(res.value!, { now: new Date('2027-01-01T10:00:00Z') });
    expect(record.status).toBe('pending');
    expect(record.price).toBe(250);
    expect(record.submittedAt).toBe('2027-01-01T10:00:00Z');
    expect(record.timezone).toBe('Asia/Kolkata');
    expect(json).not.toContain('secret@example.com');
    expect(json).not.toContain('submitterEmail');
    expect(JSON.parse(json).id).toBe(record.id);
  });
});

describe('validateEventRecord', () => {
  const base = validateSubmission(raw(), { today: TODAY }).value!;
  const { record } = buildPendingEvent(base, { now: new Date('2027-01-01T10:00:00Z') });

  it('accepts a valid pending record', () => {
    const res = validateEventRecord(record, { mode: 'pending', today: TODAY });
    expect(res.valid).toBe(true);
    expect(res.value?.status).toBe('pending');
  });

  it('requires pending status for pending records and approved for published', () => {
    expect(validateEventRecord({ ...record, status: 'approved' }, { mode: 'pending', today: TODAY }).errors.status).toBeTruthy();
    expect(validateEventRecord({ ...record, status: 'pending' }, { mode: 'published', today: TODAY }).errors.status).toBeTruthy();
    expect(validateEventRecord({ ...record, status: 'approved' }, { mode: 'published', today: TODAY }).valid).toBe(true);
  });

  it('never allows email addresses in stored records', () => {
    const res = validateEventRecord({ ...record, organizerEmail: 'x@example.com' }, { mode: 'pending', today: TODAY });
    expect(res.valid).toBe(false);
    expect(res.errors.organizerEmail).toBeTruthy();
    const res2 = validateEventRecord({ ...record, submitterEmail: 'x@example.com' }, { mode: 'published', today: TODAY });
    expect(res2.valid).toBe(false);
  });

  it('allows expired published events but rejects expired pending events', () => {
    const old = { ...record, id: 'old-event-2026', startDate: '2026-12-01', endDate: '2026-12-02', status: 'approved' };
    expect(validateEventRecord(old, { mode: 'published', today: TODAY }).valid).toBe(true);
    expect(validateEventRecord({ ...old, status: 'pending' }, { mode: 'pending', today: TODAY }).valid).toBe(false);
  });

  it('rejects bad ids, timestamps and timezones', () => {
    expect(validateEventRecord({ ...record, id: 'Bad_ID' }, { mode: 'pending', today: TODAY }).errors.id).toBeTruthy();
    expect(validateEventRecord({ ...record, submittedAt: 'yesterday' }, { mode: 'pending', today: TODAY }).errors.submittedAt).toBeTruthy();
    expect(validateEventRecord({ ...record, timezone: 'UTC' }, { mode: 'pending', today: TODAY }).errors.timezone).toBeTruthy();
  });

  it('rejects non-objects and invalid event types', () => {
    expect(validateEventRecord(null).valid).toBe(false);
    expect(validateEventRecord([]).valid).toBe(false);
    expect(validateEventRecord({ ...record, eventType: 'virtual' }, { mode: 'pending', today: TODAY }).valid).toBe(false);
  });
});

describe('duplicate detection', () => {
  const a = {
    id: 'event-a',
    title: 'Kochi Winter Carnival',
    city: 'Kochi',
    startDate: '2027-02-05',
    registrationUrl: 'https://example.com/kochi-carnival',
  };

  it('detects duplicates by id, link and title+city+date', () => {
    expect(isDuplicateEvent(a, { ...a, id: 'event-b' })).toBe(true);
    expect(isDuplicateEvent(a, { ...a, id: 'event-c', title: 'Other name', startDate: '2027-09-01' })).toBe(true);
    expect(
      isDuplicateEvent(a, { ...a, id: 'event-d', registrationUrl: 'https://example.com/other' }),
    ).toBe(true);
    expect(
      isDuplicateEvent(a, {
        ...a,
        id: 'event-e',
        title: 'Different title',
        startDate: '2027-03-01',
        registrationUrl: 'https://example.com/other',
      }),
    ).toBe(false);
  });

  it('ignores case, punctuation and trailing slashes in links and titles', () => {
    expect(
      isDuplicateEvent(a, {
        ...a,
        id: 'event-e',
        title: '  kochi winter-carnival! ',
        city: 'kochi',
        startDate: '2027-02-05',
        registrationUrl: 'https://example.com/other',
      }),
    ).toBe(true);
    expect(
      isDuplicateEvent(
        { ...a, title: 'One', city: 'Pune' },
        { ...a, id: 'z', title: 'Two', city: 'Pune', registrationUrl: 'HTTPS://EXAMPLE.COM/KOCHI-CARNIVAL/' },
      ),
    ).toBe(true);
  });

  it('findDuplicates returns all matching records', () => {
    const list = [
      { ...a },
      { ...a, id: 'event-f', title: 'Other', startDate: '2027-04-01', registrationUrl: 'https://example.com/z' },
      { ...a, id: 'event-g', title: 'Another', city: 'Pune', registrationUrl: 'https://example.com/kochi-carnival' },
    ];
    const dupes = findDuplicates(a, list);
    expect(dupes.map((d) => d.id)).toEqual(['event-a', 'event-g']);
  });
});
