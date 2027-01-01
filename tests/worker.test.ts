import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseIssueBody } from '../src/lib/submission';
import { validateSubmission } from '../src/lib/validation';
import type { EventSubmission } from '../src/types/event';

const workerModule = await import('../worker/src/index.js');
const worker = workerModule.default as {
  fetch: (request: Request, env: Record<string, unknown>) => Promise<Response>;
};

const ENV = {
  GITHUB_TOKEN: 'test-token-not-real',
  GITHUB_REPO: 'owner/repo',
  ALLOWED_ORIGINS: 'https://owner.github.io,http://localhost:5173',
};

const ORIGIN = 'https://owner.github.io';

function submission(overrides: Record<string, unknown> = {}): EventSubmission {
  return {
    title: 'Worker Test Winter Carnival',
    description: 'Three days of parades, street performances, food stalls and a floating stage by the sea.',
    category: 'Festivals',
    city: 'Kochi',
    state: 'Kerala',
    venue: 'Marine Drive Walkway',
    address: 'Marine Drive, Kochi 682031',
    startDate: '2027-11-05',
    endDate: '2027-11-07',
    startTime: '10:00',
    endTime: '22:00',
    eventType: 'offline',
    priceType: 'free',
    price: null,
    registrationUrl: 'https://example.com/worker-test-carnival',
    imageUrl: 'https://example.com/banner.jpg',
    organizer: 'Kochi Cultural Forum',
    submitterEmail: 'person@example.com',
    ...overrides,
  } as EventSubmission;
}

function post(body: unknown, origin: string | null = ORIGIN): Request {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (origin) headers.Origin = origin;
  return new Request('https://worker.example/submit', {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
}

function validBody(overrides: Record<string, unknown> = {}) {
  return { submission: submission(), website: '', startedAt: Date.now() - 10_000, ...overrides };
}

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchMock = vi.fn(async () =>
    new Response(JSON.stringify({ number: 55, html_url: 'https://github.com/owner/repo/issues/55' }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('intake worker', () => {
  it('reports health', async () => {
    const res = await worker.fetch(new Request('https://worker.example/health'), ENV);
    expect(res.status).toBe(200);
    expect((await res.json()).ok).toBe(true);
  });

  it('answers CORS preflight only for allowed origins', async () => {
    const good = await worker.fetch(
      new Request('https://worker.example/submit', { method: 'OPTIONS', headers: { Origin: ORIGIN } }),
      ENV,
    );
    expect(good.status).toBe(204);
    expect(good.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN);

    const bad = await worker.fetch(
      new Request('https://worker.example/submit', { method: 'OPTIONS', headers: { Origin: 'https://evil.example' } }),
      ENV,
    );
    expect(bad.status).toBe(403);
    expect(bad.headers.get('Access-Control-Allow-Origin')).toBeNull();
  });

  it('rejects POST requests from other origins', async () => {
    const res = await worker.fetch(post(validBody(), 'https://evil.example'), ENV);
    expect(res.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects missing configuration', async () => {
    const res = await worker.fetch(post(validBody()), { GITHUB_REPO: 'owner/repo', ALLOWED_ORIGINS: ORIGIN });
    expect(res.status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects non-JSON content and oversized bodies', async () => {
    const textReq = new Request('https://worker.example/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain', Origin: ORIGIN },
      body: 'hello',
    });
    expect((await worker.fetch(textReq, ENV)).status).toBe(415);

    const big = await worker.fetch(post(validBody({ submission: submission({ description: 'x'.repeat(30000) }) })), ENV);
    expect(big.status).toBe(413);
  });

  it('silently drops honeypot and too-fast submissions without calling GitHub', async () => {
    const honey = await worker.fetch(post(validBody({ website: 'http://spam.example' })), ENV);
    expect(honey.status).toBe(200);
    expect((await honey.json()).ok).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();

    const fast = await worker.fetch(post(validBody({ startedAt: Date.now() })), ENV);
    expect(fast.status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns field errors for invalid submissions', async () => {
    const res = await worker.fetch(
      post(validBody({ submission: submission({ title: 'No', registrationUrl: 'javascript:alert(1)', startDate: '2020-01-01' }) })),
      ENV,
    );
    expect(res.status).toBe(422);
    const data = await res.json();
    expect(data.ok).toBe(false);
    expect(data.errors.title).toBeTruthy();
    expect(data.errors.registrationUrl).toBeTruthy();
    expect(data.errors.startDate).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('accepts a submission without a registration link', async () => {
    const res = await worker.fetch(post(validBody({ submission: submission({ registrationUrl: '' }) })), ENV);
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.ok).toBe(true);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const parsed = parseIssueBody(JSON.parse(String(init.body)).body);
    expect(validateSubmission(parsed.submission, { today: '2027-01-01' }).valid).toBe(true);
  });

  it('opens a GitHub issue with the submission label and machine-readable payload', async () => {
    const sub = submission();
    const res = await worker.fetch(post(validBody({ submission: sub })), ENV);
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data).toEqual({ ok: true, issueNumber: 55, issueUrl: 'https://github.com/owner/repo/issues/55' });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.github.com/repos/owner/repo/issues');
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer test-token-not-real');
    const body = JSON.parse(String(init.body));
    expect(body.labels).toEqual(['event-submission']);
    expect(body.title).toBe('[Event Submission] Worker Test Winter Carnival - Kochi');

    const parsed = parseIssueBody(body.body);
    expect(parsed.error).toBeUndefined();
    expect(parsed.submission.title).toBe(sub.title);
    expect(parsed.submission.city).toBe('Kochi');
    expect(parsed.submission.registrationUrl).toBe('https://example.com/worker-test-carnival');
    const validated = validateSubmission(parsed.submission, { today: '2027-01-01' });
    expect(validated.valid).toBe(true);
    expect(validated.value?.price).toBeNull();
  });

  it('strips angle brackets from user text before creating the issue', async () => {
    const res = await worker.fetch(
      post(validBody({ submission: submission({ title: 'Carnival <script>alert(1)</script> Night' }) })),
      ENV,
    );
    expect(res.status).toBe(201);
    const body = JSON.parse(String((fetchMock.mock.calls[0] as [string, RequestInit])[1].body));
    expect(body.title).not.toContain('<');
    expect(body.body).not.toContain('<script>');
  });

  it('hides GitHub errors from the visitor', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ message: 'Bad credentials for token' }), { status: 401 }),
    );
    const res = await worker.fetch(post(validBody()), ENV);
    expect(res.status).toBe(502);
    const data = await res.json();
    expect(data.ok).toBe(false);
    expect(JSON.stringify(data)).not.toMatch(/Bad credentials|token/i);
  });
});
