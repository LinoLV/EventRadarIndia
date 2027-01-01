import { loadPending, loadPublished, formatErrors } from './lib/repo';
import { findDuplicates } from '../src/lib/validation';

function main(): void {
  const published = loadPublished();
  const pending = loadPending();
  let failed = false;

  for (const [label, files] of [
    ['published', published],
    ['pending', pending],
  ] as const) {
    const valid = files.filter((f) => f.record);
    for (const f of files) {
      if (!f.valid) {
        failed = true;
        console.error(`✗ ${f.dir}/${f.file}`);
        for (const line of formatErrors(f.errors)) console.error(`    ${line}`);
      } else {
        console.log(`✓ ${f.dir}/${f.file}`);
      }
    }
    const all = [...published, ...pending].filter((f) => f.record).map((f) => f.record!);
    for (const f of valid) {
      const others = all.filter((e) => e !== f.record);
      const dupes = findDuplicates(f.record!, others);
      if (dupes.length > 0) {
        failed = true;
        console.error(`✗ duplicate ${label} event ${f.record!.id}: matches ${dupes.map((d) => d.id).join(', ')}`);
      }
    }
  }

  const ids = new Map<string, string>();
  for (const f of [...published, ...pending]) {
    if (!f.record) continue;
    const prev = ids.get(f.record.id);
    if (prev) {
      failed = true;
      console.error(`✗ duplicate id "${f.record.id}" in ${prev} and ${f.dir}/${f.file}`);
    }
    ids.set(f.record.id, `${f.dir}/${f.file}`);
  }

  console.log(`\nPublished: ${published.length}, Pending: ${pending.length}`);
  if (failed) {
    console.error('\nEvent validation failed.');
    process.exit(1);
  }
  console.log('All events are valid.');
}

main();
