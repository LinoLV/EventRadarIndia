import { execSync } from 'node:child_process';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { formatErrors, listJsonFiles, PENDING_DIR, PUBLISHED_DIR, readEventFile } from './lib/repo';
import { findDuplicates } from '../src/lib/validation';
import type { EventRecord } from '../src/types/event';

export interface PrValidationReport {
  ok: boolean;
  errors: string[];
  duplicates: string[];
  files: string[];
  notes: string[];
}

function changedFiles(): string[] {
  if (process.env.PR_FILES) {
    return process.env.PR_FILES.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  }
  try {
    execSync('git fetch origin main --depth=1', { stdio: 'pipe' });
  } catch {
  }
  const out = execSync('git diff --name-only origin/main...HEAD', { encoding: 'utf8' });
  return out.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
}

function main(): void {
  const files = changedFiles();
  const labels = (process.env.PR_LABELS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const errors: string[] = [];
  const duplicates: string[] = [];
  const notes: string[] = [];
  const checked: string[] = [];

  const eventFiles = files.filter(
    (f) => (f.startsWith(`${PENDING_DIR}/`) || f.startsWith(`${PUBLISHED_DIR}/`)) && f.endsWith('.json'),
  );

  const all: { path: string; record: EventRecord }[] = [];
  for (const f of listJsonFiles(PUBLISHED_DIR)) {
    const rf = readEventFile(PUBLISHED_DIR, f, 'published');
    if (rf.record) all.push({ path: `${PUBLISHED_DIR}/${f}`, record: rf.record });
  }
  for (const f of listJsonFiles(PENDING_DIR)) {
    const rf = readEventFile(PENDING_DIR, f, 'pending');
    if (rf.record) all.push({ path: `${PENDING_DIR}/${f}`, record: rf.record });
  }

  const isSubmissionPr = labels.includes('event-submission');
  if (isSubmissionPr) {
    const unexpected = files.filter(
      (f) => !f.startsWith(`${PENDING_DIR}/`) && !f.startsWith('.submission/'),
    );
    if (unexpected.length > 0) {
      errors.push(`Submission pull requests may only add files in ${PENDING_DIR}/. Unexpected: ${unexpected.join(', ')}`);
    }
  }

  for (const path of eventFiles) {
    checked.push(path);
    const dir = path.startsWith(`${PENDING_DIR}/`) ? PENDING_DIR : PUBLISHED_DIR;
    const file = path.slice(dir.length + 1);
    const mode = dir === PENDING_DIR ? 'pending' : 'published';
    const rf = readEventFile(dir, file, mode);

    if (!rf.valid || !rf.record) {
      for (const line of formatErrors(rf.errors)) errors.push(`${path}: ${line}`);
      continue;
    }

    const others = all.filter((e) => e.path !== path).map((e) => e.record);
    const dupes = findDuplicates(rf.record, others);
    if (dupes.length > 0) {
      const ids = dupes.map((d) => d.id).join(', ');
      duplicates.push(`${path}: possible duplicate of ${ids}`);
      errors.push(`${path}: duplicate event (matches ${ids})`);
    }
    notes.push(`${path}: valid ${mode} event (${rf.record.title})`);
  }

  const idMap = new Map<string, string>();
  for (const e of all) {
    const prev = idMap.get(e.record.id);
    if (prev && prev !== e.path) {
      errors.push(`Duplicate event id "${e.record.id}" in ${prev} and ${e.path}`);
    }
    idMap.set(e.record.id, e.path);
  }

  if (files.length === 0) notes.push('No files changed.');
  if (eventFiles.length === 0) notes.push('No event files changed.');

  const report: PrValidationReport = {
    ok: errors.length === 0,
    errors,
    duplicates,
    files: checked,
    notes,
  };

  mkdirSync('.validation', { recursive: true });
  writeFileSync('.validation/report.json', JSON.stringify(report, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify(report, null, 2));

  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `ok=${report.ok}\nduplicate=${duplicates.length > 0}\n`);
  }

  if (!report.ok) process.exit(1);
}

main();
