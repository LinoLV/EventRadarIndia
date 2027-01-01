import { afterAll, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { buildIssueBody } from '../src/lib/submission';
import { validateSubmission } from '../src/lib/validation';
import type { EventSubmission } from '../src/types/event';

function run(command: string, env: Record<string, string> = {}): { status: number; stdout: string; stderr: string } {
  const res = spawnSync(command, {
    shell: true,
    encoding: 'utf8',
    env: { ...process.env, ...env },
  });
  return { status: res.status ?? 1, stdout: res.stdout ?? '', stderr: res.stderr ?? '' };
}

function readMeta(): {
  valid: boolean;
  kind: string;
  eventId?: string;
  title: string;
  filePath?: string;
  duplicateOf: string | null;
  errors: string[];
  labels: string[];
} {
  return JSON.parse(readFileSync('.submission/meta.json', 'utf8'));
}

const SUBMISSION_RAW: EventSubmission = {
  title: 'Script Test Riverfront Yoga Morning',
  description: 'A free guided yoga session on the riverfront for all ages and levels. Bring a mat and water.',
  category: 'Community Events',
  city: 'Kochi',
  state: 'Kerala',
  venue: 'Marine Drive',
  address: 'Marine Drive, Kochi',
  startDate: '2027-08-15',
  endDate: '2027-08-15',
  startTime: '06:30',
  endTime: '08:00',
  eventType: 'offline',
  priceType: 'free',
  price: null,
  registrationUrl: 'https://example.com/script-test-yoga',
  imageUrl: '',
  organizer: 'Kochi Yoga Circle',
  submitterEmail: 'private-person@example.com',
};

let eventId = '';

afterAll(() => {
  for (const dir of ['pending-events', 'src/data/events']) {
    try {
      if (!existsSync(dir)) continue;
      for (const f of readdirSync(dir)) {
        if (f.startsWith('script-test-riverfront-yoga') || f.startsWith('script-test-no-registration-link')) {
          unlinkSync(`${dir}/${f}`);
        }
      }
    } catch {
    }
  }
  rmSync('.submission', { recursive: true, force: true });
  rmSync('.validation', { recursive: true, force: true });
});

describe('scripts/process-submission.ts', () => {
  it('rejects an invalid submission with field-level errors', () => {
    const bad = { ...SUBMISSION_RAW, title: 'No', registrationUrl: 'javascript:alert(1)', startDate: '2020-01-01' };
    const res = run('npx tsx scripts/process-submission.ts', {
      ISSUE_BODY: buildIssueBody(bad),
      ISSUE_NUMBER: '1',
    });
    expect(res.status).toBe(0);
    const meta = readMeta();
    expect(meta.valid).toBe(false);
    expect(meta.kind).toBe('invalid');
    expect(meta.errors.join('\n')).toMatch(/title/i);
    expect(meta.errors.join('\n')).toMatch(/registrationUrl/i);
    expect(meta.labels).toEqual(['event-submission', 'needs-review']);
    expect(meta.filePath).toBeUndefined();
  });

  it('rejects an issue without the submission payload', () => {
    const res = run('npx tsx scripts/process-submission.ts', { ISSUE_BODY: 'hello there', ISSUE_NUMBER: '2' });
    expect(res.status).toBe(0);
    const meta = readMeta();
    expect(meta.valid).toBe(false);
    expect(meta.errors[0]).toMatch(/markers/i);
  });

  it('validates a good submission and writes a pending event file without the email', () => {
    const res = run('npx tsx scripts/process-submission.ts', {
      ISSUE_BODY: buildIssueBody(SUBMISSION_RAW),
      ISSUE_NUMBER: '3',
    });
    expect(res.status).toBe(0);
    const meta = readMeta();
    expect(meta.valid).toBe(true);
    expect(meta.kind).toBe('created');
    expect(meta.eventId).toMatch(/^script-test-riverfront-yoga-morning-kochi-20270815-/);
    expect(meta.labels).toEqual(['event-submission', 'needs-review']);
    expect(meta.title).toBe('[Event Submission] Script Test Riverfront Yoga Morning - Kochi');
    eventId = meta.eventId!;

    const file = `pending-events/${eventId}.json`;
    expect(existsSync(file)).toBe(true);
    const json = readFileSync(file, 'utf8');
    expect(json).not.toContain('private-person@example.com');
    const record = JSON.parse(json);
    expect(record.status).toBe('pending');
    expect(record.timezone).toBe('Asia/Kolkata');
    expect(record.id).toBe(eventId);
    expect(validateSubmission(record).errors.startDate).toBeUndefined();

    const prBody = readFileSync('.submission/pr-body.md', 'utf8');
    expect(prBody).toContain('**Event name:** Script Test Riverfront Yoga Morning');
    expect(prBody).toContain('**City and state:** Kochi, Kerala');
    expect(prBody).toContain('**Registration URL:** https://example.com/script-test-yoga');
    expect(prBody).not.toContain('private-person@example.com');
  });

  it('flags the same event as a duplicate on a second submission', () => {
    const res = run('npx tsx scripts/process-submission.ts', {
      ISSUE_BODY: buildIssueBody(SUBMISSION_RAW),
      ISSUE_NUMBER: '4',
    });
    expect(res.status).toBe(0);
    const meta = readMeta();
    expect(meta.valid).toBe(false);
    expect(meta.kind).toBe('duplicate');
    expect(meta.duplicateOf).toBe(eventId);
    expect(meta.labels).toEqual(['event-submission', 'duplicate']);
    expect(readFileSync('.submission/error.md', 'utf8')).toContain(eventId);
  });
});

describe('scripts/validate-pr.ts', () => {
  it('accepts a valid pending event file', () => {
    const res = run('npx tsx scripts/validate-pr.ts', { PR_FILES: `pending-events/${eventId}.json` });
    expect(res.status).toBe(0);
    const report = JSON.parse(readFileSync('.validation/report.json', 'utf8'));
    expect(report.ok).toBe(true);
    expect(report.files).toEqual([`pending-events/${eventId}.json`]);
  });

  it('fails on invalid event JSON', () => {
    const badFile = 'pending-events/zz-invalid-test-file.json';
    writeFileSync(badFile, '{"id": "zz-invalid-test-file", "title": "x"}', 'utf8');
    try {
      const res = run('npx tsx scripts/validate-pr.ts', { PR_FILES: badFile });
      expect(res.status).toBe(1);
      const report = JSON.parse(readFileSync('.validation/report.json', 'utf8'));
      expect(report.ok).toBe(false);
      expect(report.errors.length).toBeGreaterThan(2);
    } finally {
      unlinkSync(badFile);
    }
  });

  it('fails when a file name does not match the event id', () => {
    const badFile = 'pending-events/zz-renamed-test.json';
    writeFileSync(
      badFile,
      readFileSync(`pending-events/${eventId}.json`, 'utf8').replace(/"id": "[^"]+"/, '"id": "some-other-id"'),
      'utf8',
    );
    try {
      const res = run('npx tsx scripts/validate-pr.ts', { PR_FILES: badFile });
      expect(res.status).toBe(1);
      const report = JSON.parse(readFileSync('.validation/report.json', 'utf8'));
      expect(report.errors.join('\n')).toMatch(/File name must be/);
    } finally {
      unlinkSync(badFile);
    }
  });

  it('rejects unexpected files in an event-submission PR', () => {
    const res = run('npx tsx scripts/validate-pr.ts', {
      PR_FILES: `pending-events/${eventId}.json\nsrc/pages/HomePage.tsx`,
      PR_LABELS: 'event-submission,needs-review',
    });
    expect(res.status).toBe(1);
    const report = JSON.parse(readFileSync('.validation/report.json', 'utf8'));
    expect(report.errors.join('\n')).toMatch(/may only add files/i);
  });

  it('flags duplicate events in a PR', () => {
    const dupFile = 'pending-events/zz-duplicate-of-published.json';
    const original = JSON.parse(readFileSync(`pending-events/${eventId}.json`, 'utf8'));
    writeFileSync(
      dupFile,
      JSON.stringify({ ...original, id: 'zz-duplicate-of-published', title: 'Another Yoga Morning' }, null, 2),
      'utf8',
    );
    try {
      const res = run('npx tsx scripts/validate-pr.ts', { PR_FILES: dupFile });
      expect(res.status).toBe(1);
      const report = JSON.parse(readFileSync('.validation/report.json', 'utf8'));
      expect(report.duplicates.length).toBeGreaterThan(0);
      expect(report.errors.join('\n')).toMatch(/duplicate/i);
    } finally {
      unlinkSync(dupFile);
    }
  });
});

describe('scripts/promote-events.ts', () => {
  it('moves a pending event to the published dataset with status approved', () => {
    const res = run('npx tsx scripts/promote-events.ts');
    expect(res.status).toBe(0);
    expect(res.stdout).toContain(`Published ${eventId}`);
    expect(existsSync(`pending-events/${eventId}.json`)).toBe(false);
    const publishedPath = `src/data/events/${eventId}.json`;
    expect(existsSync(publishedPath)).toBe(true);
    const record = JSON.parse(readFileSync(publishedPath, 'utf8'));
    expect(record.status).toBe('approved');
    expect(record.id).toBe(eventId);
    expect(JSON.stringify(record)).not.toContain('private-person@example.com');

    const validate = run('npx tsx scripts/validate-events.ts');
    expect(validate.status).toBe(0);
    expect(validate.stdout).toContain('All events are valid.');
  });

  it('promotes and validates a pending event without a registration link', () => {
    const base = JSON.parse(readFileSync(`src/data/events/${eventId}.json`, 'utf8'));
    const noLinkId = 'script-test-no-registration-link';
    const pendingPath = `pending-events/${noLinkId}.json`;
    const publishedPath = `src/data/events/${noLinkId}.json`;
    const record = {
      ...base,
      id: noLinkId,
      title: 'Script Test Riverfront Yoga Without Link',
      status: 'pending',
      submittedAt: '2027-01-01T10:00:00Z',
    };
    delete record.registrationUrl;
    writeFileSync(pendingPath, JSON.stringify(record, null, 2) + '\n', 'utf8');
    try {
      const promote = run('npx tsx scripts/promote-events.ts');
      expect(promote.status).toBe(0);
      expect(promote.stdout).toContain(`Published ${noLinkId}`);
      const validate = run('npx tsx scripts/validate-events.ts');
      expect(validate.status).toBe(0);
      expect(validate.stdout).toContain('All events are valid.');
    } finally {
      if (existsSync(pendingPath)) unlinkSync(pendingPath);
      if (existsSync(publishedPath)) unlinkSync(publishedPath);
    }
  });

  it('skips invalid pending files and leaves them in place', () => {
    const badFile = 'pending-events/zz-broken-invalid.json';
    writeFileSync(badFile, '{"id": "zz-broken-invalid", "status": "pending"}', 'utf8');
    try {
      const res = run('npx tsx scripts/promote-events.ts');
      expect(res.status).toBe(0);
      expect(res.stdout + res.stderr).toMatch(/failed validation/i);
      expect(existsSync(badFile)).toBe(true);
      expect(existsSync('src/data/events/zz-broken-invalid.json')).toBe(false);
    } finally {
      unlinkSync(badFile);
    }
  });
});

describe('scripts/generate-seo.ts', () => {
  it('writes a sitemap with events, cities and categories, and a robots file', () => {
    const res = run('npx tsx scripts/generate-seo.ts', { SITE_URL: 'https://owner.github.io/EventRadarIndia' });
    expect(res.status).toBe(0);
    const sitemap = readFileSync('public/sitemap.xml', 'utf8');
    expect(sitemap).toContain('<loc>https://owner.github.io/EventRadarIndia/</loc>');
    expect(sitemap).toContain('https://owner.github.io/EventRadarIndia/events/');
    expect(sitemap).toContain('https://owner.github.io/EventRadarIndia/cities/kochi');
    expect(sitemap).toContain('https://owner.github.io/EventRadarIndia/categories/festivals');
    expect(sitemap).toContain(`https://owner.github.io/EventRadarIndia/events/`);
    expect(sitemap).not.toContain('&');
    expect(sitemap).toMatch(/^<\?xml/);
    const robots = readFileSync('public/robots.txt', 'utf8');
    expect(robots).toContain('User-agent: *');
    expect(robots).toContain('Allow: /');
    expect(robots).toContain('Sitemap: https://owner.github.io/EventRadarIndia/sitemap.xml');
  });
});

describe('scripts/validate-events.ts', () => {
  it('fails when a pending file contains an email address', () => {
    const file = 'pending-events/zz-email-invalid.json';
    const sample = JSON.parse(readFileSync(`src/data/events/${readdirSync('src/data/events')[0]}`, 'utf8'));
    writeFileSync(file, JSON.stringify({ ...sample, id: 'zz-email-invalid', status: 'pending', organizerEmail: 'x@example.com' }), 'utf8');
    try {
      const res = run('npx tsx scripts/validate-events.ts');
      expect(res.status).toBe(1);
      expect(res.stderr).toMatch(/organizerEmail/);
    } finally {
      unlinkSync(file);
    }
  });
});

it('keeps the pending-events directory', () => {
  mkdirSync('pending-events', { recursive: true });
  expect(existsSync('pending-events')).toBe(true);
});
