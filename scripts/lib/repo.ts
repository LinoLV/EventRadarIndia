import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { EventRecord, ValidationErrors } from '../../src/types/event';
import { validateEventRecord } from '../../src/lib/validation';

export const PUBLISHED_DIR = 'src/data/events';
export const PENDING_DIR = 'pending-events';

export interface EventFile {
  file: string;
  dir: string;
  raw: unknown;
  record: EventRecord | null;
  valid: boolean;
  errors: ValidationErrors;
  parseError?: string;
}

export function listJsonFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort();
}

export function readEventFile(dir: string, file: string, mode: 'pending' | 'published'): EventFile {
  const full = join(dir, file);
  let raw: unknown = null;
  try {
    raw = JSON.parse(readFileSync(full, 'utf8'));
  } catch (err) {
    return {
      file,
      dir,
      raw: null,
      record: null,
      valid: false,
      errors: { _: `Invalid JSON: ${(err as Error).message}` },
      parseError: (err as Error).message,
    };
  }
  const result = validateEventRecord(raw, { mode });
  const errors: ValidationErrors = { ...result.errors };
  if (result.value && file !== `${result.value.id}.json`) {
    errors.id = `File name must be "${result.value.id}.json".`;
  }
  return {
    file,
    dir,
    raw,
    record: result.value ?? null,
    valid: result.valid && Object.keys(errors).length === 0,
    errors,
  };
}

export function loadPublished(): EventFile[] {
  return listJsonFiles(PUBLISHED_DIR).map((f) => readEventFile(PUBLISHED_DIR, f, 'published'));
}

export function loadPending(): EventFile[] {
  return listJsonFiles(PENDING_DIR).map((f) => readEventFile(PENDING_DIR, f, 'pending'));
}

export function loadKnownEvents(): EventRecord[] {
  return [...loadPublished(), ...loadPending()]
    .filter((f) => f.record)
    .map((f) => f.record as EventRecord);
}

export function formatErrors(errors: ValidationErrors): string[] {
  return Object.entries(errors).map(([field, message]) => `${field}: ${message}`);
}

export function exec(command: string, options: { input?: string; allowFailure?: boolean } = {}): string {
  try {
    return execSync(command, {
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe'],
      input: options.input,
      env: process.env,
    }).trim();
  } catch (err) {
    if (options.allowFailure) return '';
    const e = err as { stderr?: string; message?: string };
    throw new Error(`Command failed: ${command}\n${e.stderr || e.message || ''}`);
  }
}
