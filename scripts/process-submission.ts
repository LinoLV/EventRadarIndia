import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { buildPrBody, buildSubmissionTitle, parseIssueBody } from '../src/lib/submission';
import { validateSubmission, findDuplicates, buildPendingEvent } from '../src/lib/validation';
import { formatErrors, loadPending, loadPublished, PENDING_DIR } from './lib/repo';
import type { EventRecord } from '../src/types/event';
import { join } from 'node:path';

const OUT_DIR = '.submission';

export interface SubmissionMeta {
  valid: boolean;
  kind: 'created' | 'invalid' | 'duplicate';
  eventId?: string;
  title: string;
  branch?: string;
  filePath?: string;
  issueNumber: number;
  duplicateOf: string | null;
  errors: string[];
  labels: string[];
  summary: string;
}

function readEnv(name: string): string {
  return process.env[name] ?? '';
}

function getIssueBody(): string {
  if (process.env.ISSUE_BODY) return process.env.ISSUE_BODY;
  const eventPath = process.env.GITHUB_EVENT_PATH;
  if (eventPath) {
    try {
      const payload = JSON.parse(readFileSync(eventPath, 'utf8'));
      if (payload?.issue?.body) return String(payload.issue.body);
    } catch {
    }
  }
  return '';
}

function main(): void {
  mkdirSync(OUT_DIR, { recursive: true });
  const issueNumber = Number(readEnv('ISSUE_NUMBER') || '0');
  const body = getIssueBody();

  let meta: SubmissionMeta | undefined;
  let prBody = '';
  let errorMd = '';
  let pendingJson: { path: string; content: string } | null = null;

  const fail = (kind: 'invalid' | 'duplicate', errors: string[], title: string, duplicateOf: string | null = null) => {
    meta = {
      valid: false,
      kind,
      title,
      issueNumber,
      duplicateOf,
      errors,
      labels: kind === 'duplicate' ? ['event-submission', 'duplicate'] : ['event-submission', 'needs-review'],
      summary: kind === 'duplicate' ? 'Possible duplicate event' : 'Submission validation failed',
    };
    errorMd = [
      `## Event submission ${kind === 'duplicate' ? 'marked as a possible duplicate' : 'needs changes'}`,
      '',
      ...errors.map((e) => `- ${e}`),
      '',
      kind === 'invalid'
        ? 'Please correct these points and submit the event again using the form on the website.'
        : 'A moderator will check whether this event is already listed. If it is new, a moderator can remove the `duplicate` label.',
      '',
    ].join('\n');
  };

  const parsed = parseIssueBody(body);
  if (parsed.error) {
    fail('invalid', [parsed.error], 'Event submission could not be parsed');
  } else {
    const validation = validateSubmission(parsed.submission);
    if (!validation.valid || !validation.value) {
      const errors = formatErrors(validation.errors);
      fail('invalid', errors.length > 0 ? errors : ['The submission is incomplete.'], 'Event submission has validation errors');
    } else {
      const submission = validation.value;
      const title = buildSubmissionTitle(submission);
      const { record } = buildPendingEvent(submission, { now: new Date() });

      const known: EventRecord[] = [
        ...loadPublished().filter((f) => f.record).map((f) => f.record as EventRecord),
        ...loadPending().filter((f) => f.record).map((f) => f.record as EventRecord),
      ];
      const duplicates = findDuplicates(record, known);
      const duplicateOf = duplicates[0]?.id ?? null;

      if (duplicateOf) {
        fail(
          'duplicate',
          [
            `This looks like a duplicate of the existing event \`${duplicateOf}\`.`,
            `Matched on: title + city + start date, event id, or the same registration link.`,
          ],
          title,
          duplicateOf,
        );
      } else {
        const filePath = join(PENDING_DIR, `${record.id}.json`);
        const json = JSON.stringify(record, null, 2) + '\n';
        pendingJson = { path: filePath, content: json };

        prBody = buildPrBody({
          record,
          issueNumber: issueNumber || undefined,
          submittedAt: record.submittedAt,
          validationNotes: [
            'Schema and required fields: **passed**',
            `Dates: **passed** (${record.startDate}${record.endDate !== record.startDate ? ` to ${record.endDate}` : ''}, not in the past)`,
            `Registration URL: ${record.registrationUrl ? `**passed** (${record.registrationUrl})` : '**not provided** (optional)'}`,
            `Category, state and event type: **passed**`,
            'Duplicate check: **passed** (no match in published events or pending submissions)',
            'Submitter email: **removed** (not present in the event file)',
          ],
        });

        meta = {
          valid: true,
          kind: 'created',
          eventId: record.id,
          title,
          branch: `submission/${record.id}`,
          filePath,
          issueNumber,
          duplicateOf: null,
          errors: [],
          labels: ['event-submission', 'needs-review'],
          summary: 'Valid event submission',
        };
      }
    }
  }

  if (pendingJson) {
    mkdirSync(PENDING_DIR, { recursive: true });
    writeFileSync(pendingJson.path, pendingJson.content, 'utf8');
  }
  if (prBody) writeFileSync(join(OUT_DIR, 'pr-body.md'), prBody, 'utf8');
  if (errorMd) writeFileSync(join(OUT_DIR, 'error.md'), errorMd, 'utf8');
  writeFileSync(join(OUT_DIR, 'meta.json'), JSON.stringify(meta!, null, 2) + '\n', 'utf8');

  console.log(JSON.stringify(meta!, null, 2));
}

main();
