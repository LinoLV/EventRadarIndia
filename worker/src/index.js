
const SUBMISSION_START = '<!-- eventradar:submission:start -->';
const SUBMISSION_END = '<!-- eventradar:submission:end -->';
const MAX_BODY_BYTES = 24 * 1024;
const MIN_FILL_MS = 2500;
const RATE_LIMIT_MAX = 4;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

const CATEGORIES = [
  'Music & Concerts', 'Festivals', 'Technology & Startups', 'Conferences', 'Workshops',
  'Art & Culture', 'Food & Drink', 'Sports', 'Education', 'Business & Networking',
  'Entertainment', 'Community Events',
];

const STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat',
  'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra',
  'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
];

const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8' };

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowed = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const ok = allowed.some((a) => {
    if (a === origin) return true;
    if (a.endsWith('/*')) return origin.startsWith(a.slice(0, -1));
    return false;
  });
  const headers = {
    ...JSON_HEADERS,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  if (ok) headers['Access-Control-Allow-Origin'] = origin;
  return { headers, originAllowed: ok, origin };
}

function json(data, status, headers) {
  return new Response(JSON.stringify(data), { status, headers });
}

function sanitizeText(value, max) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max);
}

function isValidUrl(value) {
  if (typeof value !== 'string' || value.length > 500 || /\s/.test(value)) return false;
  try {
    const url = new URL(value);
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.hostname.includes('.');
  } catch {
    return false;
  }
}

function isValidEmail(value) {
  return typeof value === 'string' && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

function isValidTime(value) {
  if (!/^\d{2}:\d{2}$/.test(value)) return false;
  const [h, m] = value.split(':').map(Number);
  return h >= 0 && h <= 23 && m >= 0 && m <= 59;
}

function todayIST() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function validateSubmission(raw) {
  const errors = {};
  const s = {
    title: sanitizeText(raw.title, 120),
    description: sanitizeText(raw.description, 4000),
    category: sanitizeText(raw.category, 60),
    city: sanitizeText(raw.city, 60),
    state: sanitizeText(raw.state, 80),
    venue: sanitizeText(raw.venue, 120),
    address: sanitizeText(raw.address, 240),
    startDate: typeof raw.startDate === 'string' ? raw.startDate.trim() : '',
    endDate: typeof raw.endDate === 'string' ? raw.endDate.trim() : '',
    startTime: typeof raw.startTime === 'string' ? raw.startTime.trim() : '',
    endTime: typeof raw.endTime === 'string' ? raw.endTime.trim() : '',
    eventType: sanitizeText(raw.eventType, 10).toLowerCase(),
    priceType: sanitizeText(raw.priceType, 10).toLowerCase(),
    registrationUrl: typeof raw.registrationUrl === 'string' ? raw.registrationUrl.trim() : '',
    imageUrl: typeof raw.imageUrl === 'string' ? raw.imageUrl.trim() : '',
    organizer: sanitizeText(raw.organizer, 100),
    organizerWebsite: typeof raw.organizerWebsite === 'string' ? raw.organizerWebsite.trim() : '',
    additionalInfo: sanitizeText(raw.additionalInfo, 1000),
    submitterEmail: typeof raw.submitterEmail === 'string' ? raw.submitterEmail.trim().toLowerCase() : '',
  };
  const today = todayIST();

  if (s.title.length < 5) errors.title = 'Title must be at least 5 characters.';
  if (s.description.length < 30) errors.description = 'Description must be at least 30 characters.';
  if (!CATEGORIES.includes(s.category)) errors.category = 'Choose a valid category.';
  if (s.city.length < 2) errors.city = 'Enter the city.';
  if (!STATES.includes(s.state)) errors.state = 'Choose a valid state or union territory.';
  if (s.venue.length < 2) errors.venue = 'Enter the venue or online platform.';
  if (!['online', 'offline', 'hybrid'].includes(s.eventType)) errors.eventType = 'Choose online, offline or hybrid.';
  if (!isValidDate(s.startDate)) errors.startDate = 'Use a valid start date.';
  else if (s.startDate < today) errors.startDate = 'Start date cannot be in the past.';
  if (!s.endDate) s.endDate = s.startDate;
  if (!isValidDate(s.endDate)) errors.endDate = 'Use a valid end date.';
  else if (isValidDate(s.startDate) && s.endDate < s.startDate) errors.endDate = 'End date cannot be before the start date.';
  if (s.startTime && !isValidTime(s.startTime)) errors.startTime = 'Use 24-hour time like 10:00.';
  if (s.endTime && !isValidTime(s.endTime)) errors.endTime = 'Use 24-hour time like 18:00.';
  if (!s.startTime) delete s.startTime;
  if (!s.endTime) delete s.endTime;
  if (!['free', 'paid'].includes(s.priceType)) errors.priceType = 'Choose free or paid.';
  let price = null;
  if (s.priceType === 'paid' && raw.price !== null && raw.price !== undefined && raw.price !== '') {
    const n = Number(raw.price);
    if (!Number.isFinite(n) || n <= 0 || n > 1000000) errors.price = 'Enter a valid ticket price in rupees.';
    else price = Math.round(n * 100) / 100;
  }
  if (!s.registrationUrl) errors.registrationUrl = 'A registration link is required.';
  else if (!isValidUrl(s.registrationUrl)) errors.registrationUrl = 'Enter a full http(s) link.';
  if (s.imageUrl && !isValidUrl(s.imageUrl)) errors.imageUrl = 'Enter a full http(s) image link, or leave it empty.';
  if (s.organizer.length < 2) errors.organizer = 'Enter the organizer name.';
  if (s.organizerWebsite && !isValidUrl(s.organizerWebsite)) errors.organizerWebsite = 'Enter a full http(s) link, or leave it empty.';
  if (!isValidEmail(s.submitterEmail)) errors.submitterEmail = 'Enter a valid email address.';
  if (Object.keys(errors).length > 0) return { valid: false, errors };

  return {
    valid: true,
    errors: {},
    submission: {
      ...s,
      address: s.address || '',
      imageUrl: s.imageUrl || '',
      price,
      ...(s.organizerWebsite ? {} : { organizerWebsite: undefined }),
      ...(s.additionalInfo ? {} : { additionalInfo: undefined }),
    },
  };
}

function escapeMdLine(value) {
  return String(value).replace(/[\r\n]+/g, ' ').replace(/[<>]/g, '').slice(0, 300);
}

function buildIssueTitle(s) {
  return `[Event Submission] ${s.title} - ${s.city}`;
}

function buildIssueBody(s) {
  const payload = JSON.stringify(s, null, 2).replace(/`/g, '\\u0060');
  return [
    '## New event submission',
    '',
    `**Event:** ${escapeMdLine(s.title)}`,
    `**City / State:** ${escapeMdLine(s.city)}, ${escapeMdLine(s.state)}`,
    `**Date:** ${escapeMdLine(s.startDate)}${s.endDate && s.endDate !== s.startDate ? ` to ${escapeMdLine(s.endDate)}` : ''}`,
    `**Category:** ${escapeMdLine(s.category)}`,
    `**Type:** ${escapeMdLine(s.eventType)} · **Price:** ${escapeMdLine(s.priceType)}`,
    `**Organizer:** ${escapeMdLine(s.organizer)}`,
    '',
    'The moderation bot checks this issue, creates a pull request with the event',
    'file in `pending-events/`, and labels it `event-submission` and `needs-review`.',
    'An admin must review and merge that pull request before the event is published.',
    '',
    SUBMISSION_START,
    '```json',
    payload,
    '```',
    SUBMISSION_END,
    '',
  ].join('\n');
}

async function rateLimited(env, ip) {
  if (!env.RATE_LIMIT || !ip) return false;
  const key = `rl:${ip}`;
  const now = Date.now();
  let list = [];
  try {
    const stored = await env.RATE_LIMIT.get(key);
    if (stored) list = JSON.parse(stored);
  } catch {
    list = [];
  }
  list = list.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (list.length >= RATE_LIMIT_MAX) return true;
  list.push(now);
  try {
    await env.RATE_LIMIT.put(key, JSON.stringify(list), { expirationTtl: 900 });
  } catch {
  }
  return false;
}

async function handleSubmit(request, env, cors) {
  if (!cors.originAllowed) {
    return json({ ok: false, error: 'Origin not allowed.' }, 403, cors.headers);
  }
  if (!env.GITHUB_TOKEN || !env.GITHUB_REPO) {
    return json({ ok: false, error: 'The intake service is not configured yet.' }, 503, cors.headers);
  }
  const contentType = request.headers.get('Content-Type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return json({ ok: false, error: 'Expected JSON.' }, 415, cors.headers);
  }

  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    return json({ ok: false, error: 'Submission is too large.' }, 413, cors.headers);
  }
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    return json({ ok: false, error: 'Invalid JSON.' }, 400, cors.headers);
  }
  if (!body || typeof body !== 'object' || !body.submission || typeof body.submission !== 'object') {
    return json({ ok: false, error: 'Submission is missing.' }, 400, cors.headers);
  }

  const filledTooFast = typeof body.startedAt !== 'number' || Date.now() - body.startedAt < MIN_FILL_MS;
  if ((typeof body.website === 'string' && body.website.trim() !== '') || filledTooFast) {
    return json({ ok: true, issueNumber: 0 }, 200, cors.headers);
  }

  const ip = request.headers.get('CF-Connecting-IP') || '';
  if (await rateLimited(env, ip)) {
    return json({ ok: false, error: 'Too many submissions. Please wait a few minutes and try again.' }, 429, cors.headers);
  }

  const result = validateSubmission(body.submission);
  if (!result.valid) {
    return json({ ok: false, error: 'Some fields need attention.', errors: result.errors }, 422, cors.headers);
  }

  const submission = result.submission;
  const issueResponse = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/issues`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'EventRadarIndia-Intake-Worker',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      title: buildIssueTitle(submission),
      body: buildIssueBody(submission),
      labels: ['event-submission'],
    }),
  });

  if (!issueResponse.ok) {
    console.error('GitHub issue creation failed', issueResponse.status, await issueResponse.text());
    return json({ ok: false, error: 'Could not create the review request. Please try again later.' }, 502, cors.headers);
  }

  const issue = await issueResponse.json();
  return json(
    { ok: true, issueUrl: issue.html_url, issueNumber: issue.number },
    201,
    cors.headers,
  );
}

export default {
  async fetch(request, env) {
    const cors = corsHeaders(request, env);
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: cors.originAllowed ? 204 : 403, headers: cors.headers });
    }
    if (request.method === 'GET' && url.pathname === '/health') {
      return json({ ok: true, service: 'eventradarindia-intake' }, 200, { ...JSON_HEADERS, ...cors.headers });
    }
    if (request.method === 'POST' && url.pathname === '/submit') {
      try {
        return await handleSubmit(request, env, cors);
      } catch (err) {
        console.error('Unhandled error', err);
        return json({ ok: false, error: 'Unexpected server error.' }, 500, cors.headers);
      }
    }
    return json({ ok: false, error: 'Not found.' }, 404, { ...JSON_HEADERS, ...cors.headers });
  },
};
