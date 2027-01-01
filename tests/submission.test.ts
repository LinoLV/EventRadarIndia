import { describe, expect, it } from 'vitest';
import {
  buildIssueBody,
  buildPrefilledIssueUrl,
  buildPrBody,
  buildReportIssueUrl,
  buildSubmissionTitle,
  parseIssueBody,
  preparePendingEvent,
  SUBMISSION_END,
  SUBMISSION_START,
} from '../src/lib/submission';
import { validateSubmission } from '../src/lib/validation';
import type { EventSubmission } from '../src/types/event';

const TODAY = '2027-01-01';

const SUBMISSION: EventSubmission = {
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
  organizerWebsite: 'https://example.com/kcf',
  additionalInfo: 'Family friendly.',
  submitterEmail: 'person@example.com',
};

describe('intake issue format', () => {
  it('builds a readable issue title', () => {
    expect(buildSubmissionTitle(SUBMISSION)).toBe('[Event Submission] Kochi Winter Carnival - Kochi');
  });

  it('builds an issue body with markers and a JSON payload', () => {
    const body = buildIssueBody(SUBMISSION);
    expect(body).toContain(SUBMISSION_START);
    expect(body).toContain(SUBMISSION_END);
    expect(body).toContain('**Event:** Kochi Winter Carnival');
    expect(body).toContain('**City / State:** Kochi, Kerala');
    expect(body).toContain('**Organizer:** Kochi Cultural Forum');
    expect(body).toContain('```json');
    expect(body.indexOf(SUBMISSION_START)).toBeLessThan(body.indexOf(SUBMISSION_END));
  });

  it('round-trips through parseIssueBody', () => {
    const parsed = parseIssueBody(buildIssueBody(SUBMISSION));
    expect(parsed.error).toBeUndefined();
    expect(parsed.submission).toEqual(SUBMISSION);
    const res = validateSubmission(parsed.submission, { today: TODAY });
    expect(res.valid).toBe(true);
  });

  it('rejects bodies without markers or with broken JSON', () => {
    expect(parseIssueBody('hello').error).toMatch(/markers/i);
    expect(parseIssueBody(`${SUBMISSION_START}\n\`\`\`json\n{not json}\n\`\`\`\n${SUBMISSION_END}`).error).toMatch(/valid JSON/i);
    expect(parseIssueBody(`${SUBMISSION_START}\n[1,2,3]\n${SUBMISSION_END}`).error).toBeTruthy();
    expect(parseIssueBody('').error).toBeTruthy();
  });

  it('is not confused by code fences inside the description', () => {
    const tricky: EventSubmission = {
      ...SUBMISSION,
      description: 'Bring your laptop. Code example: ```console npm run dev ``` and more text to pass the limit.',
    };
    const parsed = parseIssueBody(buildIssueBody(tricky));
    expect(parsed.error).toBeUndefined();
    expect(parsed.submission.description).toBe(tricky.description);
  });

  it('caps oversized payloads', () => {
    const huge = `${SUBMISSION_START}\n${'x'.repeat(70000)}\n${SUBMISSION_END}`;
    expect(parseIssueBody(huge).error).toMatch(/too large/i);
  });
});

describe('pull request body', () => {
  const record = preparePendingEvent(
    { ...SUBMISSION, submitterEmail: 'person@example.com' },
    [],
    { id: 'kochi-winter-carnival-2027', now: new Date('2027-01-03T09:30:00Z') },
  ).record;

  it('contains every required moderation field', () => {
    const body = buildPrBody({
      record,
      issueNumber: 12,
      submittedAt: '2027-01-03T09:30:00Z',
      validationNotes: ['Schema and required fields: **passed**'],
    });
    expect(body).toContain('**Event name:** Kochi Winter Carnival');
    expect(body).toContain('**City and state:** Kochi, Kerala');
    expect(body).toContain('**Event date:** 2027-02-05 to 2027-02-07');
    expect(body).toContain('**Category:** Festivals');
    expect(body).toContain('**Registration URL:** https://example.com/kochi-carnival');
    expect(body).toContain('**Organizer:** Kochi Cultural Forum');
    expect(body).toContain('**Submission timestamp:** 2027-01-03T09:30:00Z');
    expect(body).toContain('### Automated validation results');
    expect(body).toContain('Schema and required fields: **passed**');
    expect(body).toContain('**Source issue:** #12');
    expect(body).toContain('- [ ]');
    expect(body).toContain('approved');
    expect(body).not.toContain('person@example.com');
  });

  it('uses default validation lines when none are given and flags duplicates', () => {
    const body = buildPrBody({ record, submittedAt: record.submittedAt, duplicateOf: 'other-event' });
    expect(body).toContain('Schema: passed');
    expect(body).toContain('Duplicate check: **possible duplicate of `other-event`**');
  });
});

describe('preparePendingEvent', () => {
  it('generates an id and no duplicate for a new event', () => {
    const { record, duplicateOf } = preparePendingEvent(SUBMISSION, [], { now: new Date('2027-01-03T09:30:00Z') });
    expect(record.id).toMatch(/^kochi-winter-carnival-kochi-20270205-/);
    expect(record.status).toBe('pending');
    expect(duplicateOf).toBeNull();
  });

  it('detects a duplicate of an existing event', () => {
    const existing = [
      {
        id: 'existing-1',
        title: 'Kochi Winter Carnival',
        city: 'Kochi',
        startDate: '2027-02-05',
        registrationUrl: 'https://example.com/other',
      },
    ];
    const { duplicateOf } = preparePendingEvent(SUBMISSION, existing);
    expect(duplicateOf).toBe('existing-1');
  });

  it('detects a duplicate by registration URL', () => {
    const existing = [
      {
        id: 'existing-2',
        title: 'Some Other Name',
        city: 'Mumbai',
        startDate: '2027-05-01',
        registrationUrl: 'https://example.com/kochi-carnival/',
      },
    ];
    expect(preparePendingEvent(SUBMISSION, existing).duplicateOf).toBe('existing-2');
  });

  it('keeps the submitter email out of the pending record', () => {
    const { record } = preparePendingEvent(SUBMISSION, []);
    expect(JSON.stringify(record)).not.toContain('person@example.com');
    expect('organizerEmail' in record).toBe(false);
    expect('submitterEmail' in record).toBe(false);
  });
});

describe('GitHub fallback URLs', () => {
  it('builds an encoded prefilled issue URL with the submission label', () => {
    const url = buildPrefilledIssueUrl('owner/repo', SUBMISSION);
    expect(url.startsWith('https://github.com/owner/repo/issues/new?')).toBe(true);
    const params = new URL(url).searchParams;
    expect(params.get('title')).toBe('[Event Submission] Kochi Winter Carnival - Kochi');
    expect(params.get('labels')).toBe('event-submission');
    expect(params.get('body')).toContain(SUBMISSION_START);
    expect(params.get('body')).toContain(SUBMISSION_END);
  });

  it('builds a report issue URL with event details', () => {
    const url = buildReportIssueUrl('owner/repo', { id: 'evt-1', title: 'Some Event', city: 'Pune' });
    const params = new URL(url).searchParams;
    expect(params.get('title')).toBe('[Event Report] Some Event - Pune');
    expect(params.get('body')).toContain('evt-1');
    expect(params.get('labels')).toBe('report');
    expect(new URL(buildReportIssueUrl('owner/repo')).searchParams.get('title')).toBe(
      '[Event Report] Suspicious or incorrect event',
    );
  });
});
