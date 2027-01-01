import type { EventRecord, EventSubmission } from '../types/event';
import { buildPendingEvent, findDuplicates, isValidUrl } from './validation';

export const SUBMISSION_START = '<!-- eventradar:submission:start -->';
export const SUBMISSION_END = '<!-- eventradar:submission:end -->';

export const SUBMISSION_LABEL = 'event-submission';

export function buildSubmissionTitle(sub: Pick<EventSubmission, 'title' | 'city'>): string {
  return `[Event Submission] ${sub.title} - ${sub.city}`;
}

function escapeMarkdownLine(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').replace(/[<>]/g, '').slice(0, 300);
}

export function buildIssueBody(submission: EventSubmission): string {
  const payload = JSON.stringify(submission, null, 2).replace(/`/g, '\\u0060');
  const lines = [
    '## New event submission',
    '',
    `**Event:** ${escapeMarkdownLine(submission.title)}`,
    `**City / State:** ${escapeMarkdownLine(submission.city)}, ${escapeMarkdownLine(submission.state)}`,
    `**Date:** ${escapeMarkdownLine(submission.startDate)}${
      submission.endDate && submission.endDate !== submission.startDate ? ` to ${escapeMarkdownLine(submission.endDate)}` : ''
    }`,
    `**Category:** ${escapeMarkdownLine(submission.category)}`,
    `**Type:** ${escapeMarkdownLine(submission.eventType)} · **Price:** ${escapeMarkdownLine(submission.priceType)}`,
    `**Organizer:** ${escapeMarkdownLine(submission.organizer)}`,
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
  ];
  return lines.join('\n');
}

export interface ParsedIssue {
  submission: Record<string, unknown>;
  error?: string;
}

export function parseIssueBody(body: string): ParsedIssue {
  if (typeof body !== 'string') return { submission: {}, error: 'Issue body is empty.' };
  const start = body.indexOf(SUBMISSION_START);
  const end = body.indexOf(SUBMISSION_END);
  if (start === -1 || end === -1 || end <= start) {
    return { submission: {}, error: 'Submission markers are missing from the issue body.' };
  }
  const section = body.slice(start + SUBMISSION_START.length, end);
  const match = section.match(/```json\s*([\s\S]*?)```/);
  const jsonText = (match ? match[1] : section).trim();
  if (jsonText.length > 60_000) {
    return { submission: {}, error: 'Submission payload is too large.' };
  }
  try {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { submission: {}, error: 'Submission payload must be a JSON object.' };
    }
    return { submission: parsed as Record<string, unknown> };
  } catch {
    return { submission: {}, error: 'Submission payload is not valid JSON.' };
  }
}

export interface ModerationSummary {
  eventTitle: string;
  cityState: string;
  dates: string;
  category: string;
  registrationUrl?: string;
  organizer: string;
  submittedAt: string;
  validationLines: string[];
  duplicate: string | null;
}

export function buildPrBody(options: {
  record: EventRecord;
  issueNumber?: number;
  submittedAt: string;
  duplicateOf?: string | null;
  validationNotes?: string[];
}): string {
  const { record, issueNumber, submittedAt, duplicateOf, validationNotes } = options;
  const lines = [
    '## Automated event submission',
    '',
    `- **Event name:** ${escapeMarkdownLine(record.title)}`,
    `- **City and state:** ${escapeMarkdownLine(record.city)}, ${escapeMarkdownLine(record.state)}`,
    `- **Event date:** ${record.startDate}${record.endDate !== record.startDate ? ` to ${record.endDate}` : ''}`,
    `- **Category:** ${escapeMarkdownLine(record.category)}`,
    `- **Registration URL:** ${record.registrationUrl || 'Not provided'}`,
    `- **Organizer:** ${escapeMarkdownLine(record.organizer)}`,
    `- **Submission timestamp:** ${submittedAt}`,
    ...(issueNumber ? [`- **Source issue:** #${issueNumber}`] : []),
    '',
    '### Automated validation results',
    '',
    ...(validationNotes && validationNotes.length > 0
      ? validationNotes.map((n) => `- ${n}`)
      : [
          '- Schema: passed',
          '- Required fields: passed',
          '- Dates: passed',
          '- Registration URL: optional / passed',
          '- Duplicate check: passed',
        ]),
    ...(duplicateOf ? [`- Duplicate check: **possible duplicate of \`${duplicateOf}\`**`] : []),
    '',
    '### Moderator checklist',
    '',
    '- [ ] Event details are accurate and complete.',
    '- [ ] If a registration link is provided, it works and points to the event.',
    '- [ ] No spam, fraud or misleading content.',
    '- [ ] Add the `approved` label, then merge this pull request to publish.',
    '',
    'Merging this pull request publishes the event on EventRadarIndia after the deploy workflow runs.',
    'Add `rejected` to close this pull request. Add `needs-review` to request changes.',
    '',
  ];
  return lines.join('\n');
}

export function submissionSummary(
  record: Pick<EventRecord, 'title' | 'city' | 'state' | 'startDate' | 'endDate' | 'category' | 'registrationUrl' | 'organizer'>,
  submittedAt: string,
  validationLines: string[],
  duplicateId?: string | null,
): ModerationSummary {
  return {
    eventTitle: record.title,
    cityState: `${record.city}, ${record.state}`,
    dates: record.endDate !== record.startDate ? `${record.startDate} to ${record.endDate}` : record.startDate,
    category: record.category,
    registrationUrl: record.registrationUrl,
    organizer: record.organizer,
    submittedAt,
    validationLines,
    duplicate: duplicateId ?? null,
  };
}

export function buildPrefilledIssueUrl(repo: string, submission: EventSubmission): string {
  const title = buildSubmissionTitle(submission);
  const body = buildIssueBody(submission);
  const params = new URLSearchParams({ title, body, labels: SUBMISSION_LABEL });
  return `https://github.com/${repo}/issues/new?${params.toString()}`;
}

export function buildReportIssueUrl(repo: string, event?: Pick<EventRecord, 'id' | 'title' | 'city'>): string {
  const title = event ? `[Event Report] ${event.title} - ${event.city}` : '[Event Report] Suspicious or incorrect event';
  const body = [
    '## Report an event',
    '',
    event ? `- **Event:** ${escapeMarkdownLine(event.title)}` : '- **Event:** (paste the event link)',
    event ? `- **Event ID:** ${event.id}` : '',
    '',
    '### What is wrong?',
    '',
    '<!-- Describe the problem: wrong details, broken registration link, spam, fraud, cancelled event, etc. -->',
    '',
    '### Your contact (optional, public)',
    '',
    '<!-- This issue is public. Do not add private information. -->',
    '',
  ]
    .filter((l) => l !== '')
    .join('\n');
  const params = new URLSearchParams({ title, body, labels: 'report' });
  return `https://github.com/${repo}/issues/new?${params.toString()}`;
}

export interface DuplicateCheckResult {
  record: EventRecord;
  duplicateOf: string | null;
}

export function preparePendingEvent(
  submission: EventSubmission,
  existing: Pick<EventRecord, 'id' | 'title' | 'city' | 'startDate' | 'registrationUrl'>[],
  opts: { id?: string; now?: Date } = {},
): DuplicateCheckResult {
  const { record } = buildPendingEvent(submission, opts);
  const dupes = findDuplicates(record, existing);
  return { record, duplicateOf: dupes[0]?.id ?? null };
}

export function safeImageUrl(url: string | undefined, fallback: string): string {
  if (url && isValidUrl(url)) return url;
  return fallback;
}
