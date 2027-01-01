import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { validateEventRecord, findDuplicates } from '../src/lib/validation';
import { listJsonFiles, loadPublished, PENDING_DIR, PUBLISHED_DIR } from './lib/repo';
import type { EventRecord } from '../src/types/event';

function main(): void {
  mkdirSync(PUBLISHED_DIR, { recursive: true });
  const published = loadPublished()
    .filter((f) => f.record)
    .map((f) => f.record as EventRecord);

  let promoted = 0;
  let removed = 0;
  let skipped = 0;

  for (const file of listJsonFiles(PENDING_DIR)) {
    const pendingPath = join(PENDING_DIR, file);
    let raw: Record<string, unknown>;
    try {
      raw = JSON.parse(readFileSync(pendingPath, 'utf8'));
    } catch (e) {
      console.error(`✗ ${pendingPath}: invalid JSON, skipped (${(e as Error).message})`);
      skipped++;
      continue;
    }

    delete raw.organizerEmail;
    delete raw.submitterEmail;
    raw.status = 'approved';

    const result = validateEventRecord(raw, { mode: 'published' });
    if (!result.valid || !result.value) {
      console.error(`✗ ${pendingPath}: failed validation, left in pending-events/`);
      for (const [k, v] of Object.entries(result.errors)) console.error(`    ${k}: ${v}`);
      skipped++;
      continue;
    }

    const record = result.value;
    const target = join(PUBLISHED_DIR, `${record.id}.json`);
    const existing = published.find((e) => e.id === record.id);

    if (existing) {
      console.log(`• ${record.id} is already published. Removing pending copy.`);
      unlinkSync(pendingPath);
      removed++;
      continue;
    }

    const dupes = findDuplicates(record, published);
    if (dupes.length > 0) {
      console.warn(`! ${pendingPath}: possible duplicate of ${dupes.map((d) => d.id).join(', ')}. Left in pending-events/ for a moderator.`);
      skipped++;
      continue;
    }

    writeFileSync(target, JSON.stringify(record, null, 2) + '\n', 'utf8');
    unlinkSync(pendingPath);
    published.push(record);
    promoted++;
    console.log(`✓ Published ${record.id} (${record.title})`);
  }

  if (!existsSync(PENDING_DIR)) mkdirSync(PENDING_DIR, { recursive: true });

  console.log(`\nPromoted: ${promoted}, already published (pending removed): ${removed}, skipped: ${skipped}`);
}

main();
