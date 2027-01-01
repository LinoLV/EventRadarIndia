import { CATEGORY_NAMES, INDIAN_STATES } from './taxonomy';
import type {
  EventRecord,
  EventSubmission,
  EventType,
  PriceType,
  ValidationErrors,
  ValidationResult,
} from '../types/event';

export const FIELD_LIMITS = {
  title: { min: 5, max: 120 },
  description: { min: 30, max: 4000 },
  city: { min: 2, max: 60 },
  venue: { min: 2, max: 120 },
  address: { max: 240 },
  organizer: { min: 2, max: 100 },
  additionalInfo: { max: 1000 },
  url: 500,
} as const;

const EVENT_TYPES: EventType[] = ['online', 'offline', 'hybrid'];
const PRICE_TYPES: PriceType[] = ['free', 'paid'];

export function todayIST(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function sanitizeText(input: unknown, maxLength: number): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, maxLength);
}

export function isValidUrl(value: string): boolean {
  if (typeof value !== 'string' || value.length > FIELD_LIMITS.url) return false;
  if (/\s/.test(value)) return false;
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
    if (!url.hostname || !url.hostname.includes('.')) return false;
    return true;
  } catch {
    return false;
  }
}

export function isValidEmail(value: string): boolean {
  if (typeof value !== 'string' || value.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

export function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export function isValidTimeString(value: string): boolean {
  if (!/^\d{2}:\d{2}$/.test(value)) return false;
  const [h, m] = value.split(':').map(Number);
  return h >= 0 && h <= 23 && m >= 0 && m <= 59;
}

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : value == null ? '' : String(value);
}

function asNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : NaN;
}

export interface SubmissionValidationOptions {
  today?: string;
  allowPast?: boolean;
  requireEmail?: boolean;
}

export function validateSubmission(
  raw: Record<string, unknown>,
  opts: SubmissionValidationOptions = {},
): ValidationResult<EventSubmission> {
  const today = opts.today ?? todayIST();
  const allowPast = opts.allowPast === true;
  const errors: ValidationErrors = {};

  const title = sanitizeText(raw.title, FIELD_LIMITS.title.max);
  const description = sanitizeText(raw.description, FIELD_LIMITS.description.max);
  const category = sanitizeText(raw.category, 60);
  const city = sanitizeText(raw.city, FIELD_LIMITS.city.max);
  const state = sanitizeText(raw.state, 80);
  const eventTypeRaw = sanitizeText(raw.eventType, 10).toLowerCase();
  const venue = sanitizeText(raw.venue, FIELD_LIMITS.venue.max);
  const address = sanitizeText(raw.address, FIELD_LIMITS.address.max);
  const startDate = asString(raw.startDate).trim();
  const endDate = asString(raw.endDate).trim() || startDate;
  const startTime = asString(raw.startTime).trim();
  const endTime = asString(raw.endTime).trim();
  const priceTypeRaw = sanitizeText(raw.priceType, 10).toLowerCase();
  const registrationUrl = asString(raw.registrationUrl).trim();
  const imageUrl = asString(raw.imageUrl).trim();
  const organizer = sanitizeText(raw.organizer, FIELD_LIMITS.organizer.max);
  const organizerWebsite = asString(raw.organizerWebsite).trim();
  const additionalInfo = sanitizeText(raw.additionalInfo, FIELD_LIMITS.additionalInfo.max);
  const submitterEmail = asString(raw.submitterEmail).trim().toLowerCase();

  if (title.length < FIELD_LIMITS.title.min) {
    errors.title = `Title must be at least ${FIELD_LIMITS.title.min} characters.`;
  }
  if (description.length < FIELD_LIMITS.description.min) {
    errors.description = `Description must be at least ${FIELD_LIMITS.description.min} characters. Describe the event, who it is for, and what to expect.`;
  }
  if (!CATEGORY_NAMES.includes(category)) {
    errors.category = 'Choose a valid category.';
  }
  if (city.length < FIELD_LIMITS.city.min) {
    errors.city = 'Enter the city where the event happens.';
  }
  if (!INDIAN_STATES.includes(state)) {
    errors.state = 'Choose an Indian state or union territory.';
  }
  if (!EVENT_TYPES.includes(eventTypeRaw as EventType)) {
    errors.eventType = 'Choose online, offline or hybrid.';
  }
  const eventType = eventTypeRaw as EventType;

  if (venue.length < FIELD_LIMITS.venue.min) {
    errors.venue = eventType === 'online' ? 'Enter "Online" or the platform name.' : 'Enter the venue name.';
  }
  if (address.length > FIELD_LIMITS.address.max) {
    errors.address = 'Address is too long.';
  }

  if (!startDate) {
    errors.startDate = 'Start date is required.';
  } else if (!isValidDateString(startDate)) {
    errors.startDate = 'Use a valid date (YYYY-MM-DD).';
  } else if (!allowPast && startDate < today) {
    errors.startDate = 'Start date cannot be in the past.';
  } else if (!allowPast && startDate > addDays(today, 365 * 3)) {
    errors.startDate = 'Start date is too far in the future.';
  }

  if (!endDate) {
    errors.endDate = 'End date is required.';
  } else if (!isValidDateString(endDate)) {
    errors.endDate = 'Use a valid date (YYYY-MM-DD).';
  } else if (isValidDateString(startDate) && endDate < startDate) {
    errors.endDate = 'End date cannot be before the start date.';
  } else if (isValidDateString(startDate) && endDate > addDays(startDate, 60)) {
    errors.endDate = 'An event cannot run for more than 60 days.';
  }

  if (startTime && !isValidTimeString(startTime)) {
    errors.startTime = 'Use 24-hour time like 10:00.';
  }
  if (endTime && !isValidTimeString(endTime)) {
    errors.endTime = 'Use 24-hour time like 18:00.';
  }
  if (
    !errors.startTime &&
    !errors.endTime &&
    startTime &&
    endTime &&
    startDate === endDate &&
    endTime <= startTime
  ) {
    errors.endTime = 'End time must be after the start time.';
  }

  if (!PRICE_TYPES.includes(priceTypeRaw as PriceType)) {
    errors.priceType = 'Choose free or paid.';
  }
  const priceType = priceTypeRaw as PriceType;
  let price: number | null = null;
  if (priceType === 'paid') {
    const parsed = asNumber(raw.price);
    if (parsed !== null) {
      if (Number.isNaN(parsed) || parsed <= 0) {
        errors.price = 'Enter a ticket price in rupees, or leave it empty.';
      } else if (parsed > 1_000_000) {
        errors.price = 'Ticket price looks too high.';
      } else {
        price = Math.round(parsed * 100) / 100;
      }
    }
  }

  if (!registrationUrl) {
    errors.registrationUrl = 'A registration or ticket link is required.';
  } else if (!isValidUrl(registrationUrl)) {
    errors.registrationUrl = 'Enter a full http(s) link, for example https://example.com/register.';
  }

  if (imageUrl && !isValidUrl(imageUrl)) {
    errors.imageUrl = 'Enter a full http(s) image link, or leave it empty.';
  }

  if (organizer.length < FIELD_LIMITS.organizer.min) {
    errors.organizer = 'Enter the organizer name.';
  }

  if (organizerWebsite && !isValidUrl(organizerWebsite)) {
    errors.organizerWebsite = 'Enter a full http(s) link, or leave it empty.';
  }

  if (opts.requireEmail !== false && !isValidEmail(submitterEmail)) {
    errors.submitterEmail = 'Enter a valid email address for moderation contact.';
  }

  const valid = Object.keys(errors).length === 0;
  if (!valid) return { valid, errors };

  return {
    valid: true,
    errors: {},
    value: {
      title,
      description,
      category,
      city,
      state,
      venue,
      address,
      startDate,
      endDate,
      startTime: startTime || undefined,
      endTime: endTime || undefined,
      eventType,
      priceType,
      price,
      registrationUrl,
      imageUrl: imageUrl || '',
      organizer,
      organizerWebsite: organizerWebsite || undefined,
      additionalInfo: additionalInfo || undefined,
      submitterEmail,
    },
  };
}

export function validateEventRecord(
  raw: unknown,
  opts: { mode?: 'pending' | 'published'; today?: string } = {},
): ValidationResult<EventRecord> {
  const mode = opts.mode ?? 'pending';
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, errors: { _: 'Event must be a JSON object.' } };
  }
  const obj = raw as Record<string, unknown>;
  const today = opts.today ?? todayIST();
  const errors: ValidationErrors = {};

  const id = asString(obj.id);
  if (!/^[a-z0-9][a-z0-9-]{2,90}$/.test(id)) {
    errors.id = 'id must be a lowercase slug of 3-91 characters.';
  }
  if ('organizerEmail' in obj || 'submitterEmail' in obj) {
    errors.organizerEmail = 'Email addresses must not be stored in event files.';
  }

  const submission = validateSubmission(obj, { today, allowPast: mode === 'published', requireEmail: false });
  for (const key of Object.keys(submission.errors)) {
    errors[key] = submission.errors[key];
  }

  if (obj.endDate === undefined || obj.endDate === '') {
    errors.endDate = 'End date is required.';
  }
  if (mode === 'published') {
    const dateErrors = validateDatesOnly(
      asString(obj.startDate),
      asString(obj.endDate),
      asString(obj.startTime) || undefined,
      asString(obj.endTime) || undefined,
      undefined,
    );
    for (const key of Object.keys(dateErrors)) errors[key] = dateErrors[key];
  }

  const status = asString(obj.status);
  if (mode === 'pending' && status !== 'pending') {
    errors.status = 'Pending event status must be "pending".';
  }
  if (mode === 'published' && status !== 'approved') {
    errors.status = 'Published event status must be "approved".';
  }

  const submittedAt = asString(obj.submittedAt);
  if (!submittedAt || Number.isNaN(Date.parse(submittedAt))) {
    errors.submittedAt = 'submittedAt must be an ISO timestamp.';
  }

  const timezone = asString(obj.timezone) || 'Asia/Kolkata';
  if (timezone !== 'Asia/Kolkata') {
    errors.timezone = 'timezone must be Asia/Kolkata.';
  }

  if (obj.organizerWebsite !== undefined && !isValidUrl(asString(obj.organizerWebsite))) {
    errors.organizerWebsite = 'Enter a full http(s) link, or leave it empty.';
  }

  if (Object.keys(errors).length > 0 || !submission.value) {
    return { valid: false, errors };
  }

  const s = submission.value;
  const value: EventRecord = {
    id,
    title: s.title,
    description: s.description,
    category: s.category,
    city: s.city,
    state: s.state,
    venue: s.venue,
    address: s.address ?? '',
    startDate: s.startDate,
    endDate: s.endDate,
    startTime: s.startTime,
    endTime: s.endTime,
    timezone: 'Asia/Kolkata',
    eventType: s.eventType,
    priceType: s.priceType,
    price: s.price,
    registrationUrl: s.registrationUrl,
    imageUrl: s.imageUrl ?? '',
    organizer: s.organizer,
    organizerWebsite: s.organizerWebsite,
    additionalInfo: s.additionalInfo,
    status: mode === 'pending' ? 'pending' : 'approved',
    submittedAt,
    ...(obj.featured === true ? { featured: true } : {}),
  };

  for (const key of Object.keys(value) as (keyof EventRecord)[]) {
    if (value[key] === undefined) delete value[key];
  }
  return { valid: true, errors: {}, value };
}

function validateDatesOnly(
  startDate: string,
  endDate: string,
  startTime: string | undefined,
  endTime: string | undefined,
  today: string | undefined,
): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!isValidDateString(startDate)) {
    errors.startDate = 'Use a valid date (YYYY-MM-DD).';
  } else if (today && startDate < today) {
    errors.startDate = 'Start date cannot be in the past.';
  }
  if (!isValidDateString(endDate)) {
    errors.endDate = 'Use a valid date (YYYY-MM-DD).';
  } else if (isValidDateString(startDate) && endDate < startDate) {
    errors.endDate = 'End date cannot be before the start date.';
  }
  if (startTime && !isValidTimeString(startTime)) errors.startTime = 'Use 24-hour time like 10:00.';
  if (endTime && !isValidTimeString(endTime)) errors.endTime = 'Use 24-hour time like 18:00.';
  if (!errors.startTime && !errors.endTime && startTime && endTime && startDate === endDate && endTime <= startTime) {
    errors.endTime = 'End time must be after the start time.';
  }
  return errors;
}

export function generateEventId(title: string, city: string, startDate: string): string {
  const base = `${title} ${city}`
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .split('-')
    .slice(0, 8)
    .join('-')
    .slice(0, 60) || 'event';
  const datePart = startDate.replace(/-/g, '');
  const seed = `${title.toLowerCase()}|${city.toLowerCase()}|${startDate}`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const suffix = (hash >>> 0).toString(36).padStart(6, '0').slice(0, 6);
  return `${base}-${datePart}-${suffix}`.slice(0, 91);
}

export function buildPendingEvent(
  submission: EventSubmission,
  opts: { id?: string; now?: Date } = {},
): { record: EventRecord; json: string } {
  const now = opts.now ?? new Date();
  const id = opts.id ?? generateEventId(submission.title, submission.city, submission.startDate);
  const record: EventRecord = {
    id,
    title: submission.title,
    description: submission.description,
    category: submission.category,
    city: submission.city,
    state: submission.state,
    venue: submission.venue,
    address: submission.address ?? '',
    startDate: submission.startDate,
    endDate: submission.endDate,
    ...(submission.startTime ? { startTime: submission.startTime } : {}),
    ...(submission.endTime ? { endTime: submission.endTime } : {}),
    timezone: 'Asia/Kolkata',
    eventType: submission.eventType,
    priceType: submission.priceType,
    price: submission.priceType === 'paid' ? submission.price ?? null : null,
    registrationUrl: submission.registrationUrl,
    imageUrl: submission.imageUrl ?? '',
    organizer: submission.organizer,
    ...(submission.organizerWebsite ? { organizerWebsite: submission.organizerWebsite } : {}),
    ...(submission.additionalInfo ? { additionalInfo: submission.additionalInfo } : {}),
    status: 'pending',
    submittedAt: now.toISOString().slice(0, 19) + 'Z',
  };
  return { record, json: JSON.stringify(record, null, 2) + '\n' };
}

export function isDuplicateEvent(
  candidate: Pick<EventRecord, 'id' | 'title' | 'city' | 'startDate' | 'registrationUrl'>,
  existing: Pick<EventRecord, 'id' | 'title' | 'city' | 'startDate' | 'registrationUrl'>,
): boolean {
  if (candidate.id === existing.id) return true;
  const norm = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  if (
    candidate.registrationUrl &&
    existing.registrationUrl &&
    candidate.registrationUrl.replace(/\/+$/, '').toLowerCase() ===
      existing.registrationUrl.replace(/\/+$/, '').toLowerCase()
  ) {
    return true;
  }
  return (
    norm(candidate.title) === norm(existing.title) &&
    norm(candidate.city) === norm(existing.city) &&
    candidate.startDate === existing.startDate
  );
}

export function findDuplicates(
  candidate: Pick<EventRecord, 'id' | 'title' | 'city' | 'startDate' | 'registrationUrl'>,
  existing: Pick<EventRecord, 'id' | 'title' | 'city' | 'startDate' | 'registrationUrl'>[],
): Pick<EventRecord, 'id' | 'title' | 'city' | 'startDate' | 'registrationUrl'>[] {
  return existing.filter((e) => isDuplicateEvent(candidate, e));
}
