import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import type { PrValidationReport } from './validate-pr';

function gh(args: string): string {
  return execSync(`gh ${args}`, { encoding: 'utf8', env: process.env }).trim();
}

function ghSafe(args: string): void {
  try {
    execSync(`gh ${args}`, { stdio: 'pipe', env: process.env });
  } catch (e) {
    console.error(`gh ${args} failed: ${(e as Error).message}`);
  }
}

function comment(pr: number, body: string): void {
  try {
    gh(`pr comment ${pr} --edit-last --body ${JSON.stringify(body)}`);
  } catch {
    ghSafe(`pr comment ${pr} --body ${JSON.stringify(body)}`);
  }
}

function main(): void {
  const pr = Number(process.env.PR_NUMBER || '0');
  const reportPath = '.validation/report.json';
  if (!pr || !existsSync(reportPath)) {
    console.log('No PR number or report. Nothing to label.');
    return;
  }
  const report = JSON.parse(readFileSync(reportPath, 'utf8')) as PrValidationReport;
  const labels = new Set(
    (process.env.PR_LABELS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  );
  const touchedEvents = report.files.length > 0;
  const verdict = labels.has('approved') || labels.has('rejected');

  const toAdd: string[] = [];
  if (!report.ok && !verdict && !labels.has('needs-review')) toAdd.push('needs-review');
  if (report.ok && touchedEvents && !verdict && !labels.has('needs-review')) toAdd.push('needs-review');
  if (report.duplicates.length > 0 && !labels.has('duplicate') && !labels.has('rejected')) toAdd.push('duplicate');

  for (const label of toAdd) {
    ghSafe(`pr edit ${pr} --add-label ${JSON.stringify(label)}`);
    console.log(`Added label: ${label}`);
  }

  if (!touchedEvents) {
    console.log('No event files touched. No comment.');
    return;
  }

  if (report.ok) {
    if (report.duplicates.length === 0) {
      comment(
        pr,
        [
          '## Automated validation passed',
          '',
          'All event files in this pull request are valid:',
          '',
          ...report.notes.map((n) => `- ${n}`),
          '',
          'A moderator will review this pull request. Add the `approved` label, then merge to publish.',
          '',
        ].join('\n'),
      );
    }
  } else {
    comment(
      pr,
      [
        '## Automated validation failed',
        '',
        ...report.errors.map((e) => `- ${e}`),
        '',
        'Fix the problems above and push again, or ask a moderator for help.',
        '',
      ].join('\n'),
    );
  }
}

main();
