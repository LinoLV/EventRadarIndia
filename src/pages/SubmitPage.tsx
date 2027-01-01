import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { PageHero } from '../components/Section';
import { AlertIcon, ArrowRightIcon, CheckIcon } from '../components/Icons';
import { CATEGORIES, CITY_SUGGESTIONS as CITIES, INDIAN_STATES, POPULAR_CITIES } from '../lib/taxonomy';
import { buildPendingEvent, isValidUrl, todayIST, validateSubmission } from '../lib/validation';
import type { EventRecord, EventSubmission, ValidationErrors } from '../types/event';
import { openExternal, submitEvent, type SubmitResult } from '../lib/api';
import { formatEventDates, formatPrice, formatEventTime } from '../lib/eventUtils';
import { useSeo } from '../lib/seo';
import { SUBMISSION_ENDPOINT } from '../lib/config';

interface FormState {
  title: string;
  description: string;
  category: string;
  city: string;
  state: string;
  venue: string;
  address: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  eventType: 'online' | 'offline' | 'hybrid';
  priceType: 'free' | 'paid';
  price: string;
  registrationUrl: string;
  imageUrl: string;
  organizer: string;
  organizerWebsite: string;
  additionalInfo: string;
  submitterEmail: string;
  consent: boolean;
  website: string;
}

const EMPTY_FORM: FormState = {
  title: '',
  description: '',
  category: '',
  city: '',
  state: '',
  venue: '',
  address: '',
  startDate: '',
  endDate: '',
  startTime: '',
  endTime: '',
  eventType: 'offline',
  priceType: 'free',
  price: '',
  registrationUrl: '',
  imageUrl: '',
  organizer: '',
  organizerWebsite: '',
  additionalInfo: '',
  submitterEmail: '',
  consent: false,
  website: '',
};

function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="field-error" role="alert">
      <AlertIcon className="mt-px h-3.5 w-3.5 shrink-0" />
      {message}
    </p>
  );
}

function inputClass(hasError: boolean): string {
  return `field-input ${hasError ? 'field-input-error' : ''}`;
}

const DATE_MIN = todayIST();

export default function SubmitPage() {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [preview, setPreview] = useState<EventRecord | null>(null);
  const [previewError, setPreviewError] = useState('');
  const startedAt = useRef<number>(Date.now());
  const finalSubmitAt = useRef<number>(0);

  useSeo({
    title: 'Submit an Event — Free, No Account Needed',
    description:
      'Submit an event happening anywhere in India in under two minutes. No account, no login. A moderator reviews each event before it is published.',
    path: '/submit',
  });

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'city') {
        const match = POPULAR_CITIES.find((c) => c.name.toLowerCase() === String(value).trim().toLowerCase());
        if (match) next.state = match.state;
      }
      if (key === 'eventType' && value === 'online' && !prev.venue) next.venue = 'Online';
      if (key === 'priceType' && value === 'free') next.price = '';
      return next;
    });
    setErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      if (key === 'eventType') delete next.venue;
      if (key === 'city') delete next.state;
      return next;
    });
  }

  function onText(key: keyof FormState) {
    return (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      update(key, e.target.value as FormState[typeof key]);
  }

  function buildForValidation() {
    return {
      ...form,
      endDate: form.endDate || form.startDate,
      price: form.price === '' ? null : Number(form.price),
    };
  }

  function validateAll(): EventSubmission | null {
    const res = validateSubmission(buildForValidation());
    const nextErrors: ValidationErrors = { ...res.errors };
    if (!form.consent) {
      nextErrors.consent = 'Please confirm that the information is accurate and can be listed publicly.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !res.value) {
      const firstKey = Object.keys(nextErrors)[0];
      const el = document.querySelector<HTMLElement>(`[data-field="${firstKey}"]`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.focus({ preventScroll: true });
      }
      return null;
    }
    return res.value;
  }

  function onPreview() {
    setPreviewError('');
    const res = validateSubmission(buildForValidation());
    if (!res.value || Object.keys(res.errors).length > 0) {
      setErrors(res.errors);
      setPreviewError('Fix the highlighted fields to see a preview.');
      return;
    }
    const { record } = buildPendingEvent(res.value, { now: new Date() });
    setPreview(record);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    finalSubmitAt.current = Date.now();
    if (submitting) return;

    const elapsed = finalSubmitAt.current - startedAt.current;
    if (form.website.trim() !== '' || elapsed < 3000) {
      setResult({ ok: true, mode: 'worker' });
      return;
    }

    try {
      const key = 'eri:submit-times';
      const recent = (JSON.parse(localStorage.getItem(key) || '[]') as number[]).filter(
        (t) => Date.now() - t < 10 * 60 * 1000,
      );
      if (recent.length >= 3) {
        setResult({ ok: false, error: 'You have sent several submissions in a short time. Please wait a few minutes.' });
        return;
      }
      recent.push(Date.now());
      localStorage.setItem(key, JSON.stringify(recent));
    } catch {
    }

    const submission = validateAll();
    if (!submission) return;

    setSubmitting(true);
    setResult(null);
    const res = await submitEvent(submission, { honeypot: form.website, startedAt: startedAt.current });
    setSubmitting(false);
    setResult(res);
    if (res.ok) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (res.mode === 'manual') openExternal(res.issueUrl);
    } else {
      if (res.errors) setErrors((prev) => ({ ...prev, ...res.errors }));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  if (result?.ok) {
    return (
      <section className="container-page py-16 sm:py-24">
        <div className="mx-auto max-w-2xl rounded-3xl border border-ink/10 bg-white p-6 text-center shadow-lift sm:p-10">
          <span className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-green-50 text-green-700">
            <CheckIcon className="h-8 w-8" />
          </span>
          <h1 className="font-display text-3xl font-semibold text-ink sm:text-4xl">
            {result.mode === 'manual' ? 'One last step on GitHub' : 'Submission received'}
          </h1>

          {result.mode === 'manual' ? (
            <>
              <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-ink-soft">
                We opened a GitHub issue with your event details. If a new tab did not open, use the button below.
              </p>
              <p className="mx-auto mt-3 max-w-lg rounded-xl bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
                Note: this site is running without its automatic intake service. The GitHub fallback asks you to sign in
                to GitHub. The project administrator can enable fully anonymous intake by deploying the included worker
                (see the README).
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button type="button" className="btn-primary" onClick={() => openExternal((result as { issueUrl: string }).issueUrl)}>
                  Open the GitHub issue <ArrowRightIcon className="h-4 w-4" />
                </button>
                <button type="button" className="btn-outline" onClick={() => setResult(null)}>
                  Back to the form
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-ink-soft">
                Thank you. Your event entered the review queue. A moderator checks every submission before it appears
                on EventRadarIndia.
              </p>
              <ol className="mx-auto mt-6 max-w-md space-y-3 text-left text-sm text-ink-soft">
                {[
                  'A bot validates your event and opens a pull request for review.',
                  'A moderator checks the details and the registration link if provided.',
                  'When approved and merged, your event goes live on the site.',
                ].map((step, i) => (
                  <li key={step} className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-saffron-100 text-xs font-bold text-saffron-800">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
              {result.issueUrl && (
                <p className="mt-6 text-sm">
                  <a href={result.issueUrl} target="_blank" rel="noreferrer noopener" className="font-semibold text-saffron-700 hover:underline">
                    Track your submission on GitHub
                  </a>
                </p>
              )}
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link to="/events" className="btn-primary">
                  Explore events <ArrowRightIcon className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => {
                    setForm(EMPTY_FORM);
                    setErrors({});
                    setResult(null);
                    startedAt.current = Date.now();
                  }}
                >
                  Submit another event
                </button>
              </div>
            </>
          )}
        </div>
      </section>
    );
  }

  return (
    <>
      <PageHero eyebrow="No account · No login · About 2 minutes" title="Submit an event">
        <p>
          Anyone can list an event happening anywhere in India. Fill this form and a moderator reviews it. If it is
          approved, it goes live for free.
        </p>
      </PageHero>

      <section className="container-page py-8 sm:py-12">
        <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
          <form onSubmit={onSubmit} noValidate className="space-y-8" aria-label="Event submission form">
            {result && !result.ok && (
              <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
                <AlertIcon className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="font-semibold">We could not send your submission.</p>
                  <p className="mt-0.5">{result.error}</p>
                </div>
              </div>
            )}

            {previewError && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">
                {previewError}
              </div>
            )}

            <FormSection step="1" title="Event basics" subtitle="What is happening?">
              <div data-field="title">
                <label htmlFor="title" className="field-label">
                  Event title <span className="text-saffron-600">*</span>
                </label>
                <input
                  id="title"
                  type="text"
                  value={form.title}
                  onChange={onText('title')}
                  maxLength={120}
                  placeholder="e.g. Bengaluru Indie Music Festival"
                  className={inputClass(!!errors.title)}
                  aria-invalid={!!errors.title}
                  aria-describedby={errors.title ? 'title-error' : undefined}
                />
                <div className="flex justify-between">
                  <ErrorText message={errors.title} />
                  <span className="field-hint ml-auto">{form.title.length}/120</span>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div data-field="category">
                  <label htmlFor="category" className="field-label">
                    Category <span className="text-saffron-600">*</span>
                  </label>
                  <select
                    id="category"
                    value={form.category}
                    onChange={onText('category')}
                    className={inputClass(!!errors.category)}
                    aria-invalid={!!errors.category}
                  >
                    <option value="">Choose a category</option>
                    {CATEGORIES.map((c) => (
                      <option key={c.slug} value={c.name}>
                        {c.emoji} {c.name}
                      </option>
                    ))}
                  </select>
                  <ErrorText message={errors.category} />
                </div>
                <div data-field="organizer">
                  <label htmlFor="organizer" className="field-label">
                    Organizer name <span className="text-saffron-600">*</span>
                  </label>
                  <input
                    id="organizer"
                    type="text"
                    value={form.organizer}
                    onChange={onText('organizer')}
                    maxLength={100}
                    placeholder="Club, company or person"
                    className={inputClass(!!errors.organizer)}
                    aria-invalid={!!errors.organizer}
                  />
                  <ErrorText message={errors.organizer} />
                </div>
              </div>

              <div data-field="description">
                <label htmlFor="description" className="field-label">
                  Event description <span className="text-saffron-600">*</span>
                </label>
                <textarea
                  id="description"
                  rows={5}
                  value={form.description}
                  onChange={onText('description')}
                  maxLength={4000}
                  placeholder="Describe the event, who it is for, and what visitors can expect. Include highlights, lineup, schedule or speakers."
                  className={inputClass(!!errors.description)}
                  aria-invalid={!!errors.description}
                />
                <div className="flex justify-between">
                  <ErrorText message={errors.description} />
                  <span className="field-hint ml-auto">{form.description.length}/4000</span>
                </div>
              </div>
            </FormSection>

            <FormSection step="2" title="When and where" subtitle="Dates, times and location">
              <div className="grid gap-5 sm:grid-cols-2">
                <div data-field="startDate">
                  <label htmlFor="startDate" className="field-label">
                    Start date <span className="text-saffron-600">*</span>
                  </label>
                  <input
                    id="startDate"
                    type="date"
                    min={DATE_MIN}
                    value={form.startDate}
                    onChange={onText('startDate')}
                    className={inputClass(!!errors.startDate)}
                    aria-invalid={!!errors.startDate}
                  />
                  <ErrorText message={errors.startDate} />
                </div>
                <div data-field="endDate">
                  <label htmlFor="endDate" className="field-label">
                    End date <span className="text-saffron-600">*</span>
                  </label>
                  <input
                    id="endDate"
                    type="date"
                    min={form.startDate || DATE_MIN}
                    value={form.endDate}
                    onChange={onText('endDate')}
                    className={inputClass(!!errors.endDate)}
                    aria-invalid={!!errors.endDate}
                  />
                  <p className="field-hint">Same as the start date for a one-day event.</p>
                  <ErrorText message={errors.endDate} />
                </div>
                <div data-field="startTime">
                  <label htmlFor="startTime" className="field-label">
                    Start time <span className="text-ink-muted">(optional)</span>
                  </label>
                  <input
                    id="startTime"
                    type="time"
                    value={form.startTime}
                    onChange={onText('startTime')}
                    className={inputClass(!!errors.startTime)}
                  />
                  <ErrorText message={errors.startTime} />
                </div>
                <div data-field="endTime">
                  <label htmlFor="endTime" className="field-label">
                    End time <span className="text-ink-muted">(optional)</span>
                  </label>
                  <input
                    id="endTime"
                    type="time"
                    value={form.endTime}
                    onChange={onText('endTime')}
                    className={inputClass(!!errors.endTime)}
                  />
                  <ErrorText message={errors.endTime} />
                </div>
              </div>

              <div data-field="eventType">
                <span className="field-label">
                  Event type <span className="text-saffron-600">*</span>
                </span>
                <div className="grid gap-3 sm:grid-cols-3">
                  {(
                    [
                      { value: 'offline', label: 'In person', hint: 'A physical venue' },
                      { value: 'online', label: 'Online', hint: 'Webinar, livestream or call' },
                      { value: 'hybrid', label: 'Hybrid', hint: 'Both venue and online' },
                    ] as const
                  ).map((opt) => (
                    <label
                      key={opt.value}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition ${
                        form.eventType === opt.value
                          ? 'border-saffron-500 bg-saffron-50/60 ring-1 ring-saffron-500/30'
                          : 'border-ink/15 bg-white hover:border-saffron-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="eventType"
                        checked={form.eventType === opt.value}
                        onChange={() => update('eventType', opt.value)}
                        className="mt-0.5 h-4 w-4 accent-saffron-600"
                      />
                      <span>
                        <span className="block text-sm font-semibold text-ink">{opt.label}</span>
                        <span className="block text-xs text-ink-muted">{opt.hint}</span>
                      </span>
                    </label>
                  ))}
                </div>
                <ErrorText message={errors.eventType} />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div data-field="city">
                  <label htmlFor="city" className="field-label">
                    City <span className="text-saffron-600">*</span>
                  </label>
                  <input
                    id="city"
                    type="text"
                    list="city-suggestions"
                    value={form.city}
                    onChange={onText('city')}
                    maxLength={60}
                    placeholder="Start typing, e.g. Kochi"
                    className={inputClass(!!errors.city)}
                    aria-invalid={!!errors.city}
                    autoComplete="off"
                  />
                  <datalist id="city-suggestions">
                    {CITIES.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                  <ErrorText message={errors.city} />
                </div>
                <div data-field="state">
                  <label htmlFor="state" className="field-label">
                    State or union territory <span className="text-saffron-600">*</span>
                  </label>
                  <select
                    id="state"
                    value={form.state}
                    onChange={onText('state')}
                    className={inputClass(!!errors.state)}
                    aria-invalid={!!errors.state}
                  >
                    <option value="">Choose a state</option>
                    {INDIAN_STATES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <ErrorText message={errors.state} />
                </div>
              </div>

              <div data-field="venue">
                <label htmlFor="venue" className="field-label">
                  Venue or online platform <span className="text-saffron-600">*</span>
                </label>
                <input
                  id="venue"
                  type="text"
                  value={form.venue}
                  onChange={onText('venue')}
                  maxLength={120}
                  placeholder={form.eventType === 'online' ? 'e.g. Zoom, YouTube Live' : 'e.g. Music Academy, TTK Road'}
                  className={inputClass(!!errors.venue)}
                  aria-invalid={!!errors.venue}
                />
                <ErrorText message={errors.venue} />
              </div>

              <div data-field="address">
                <label htmlFor="address" className="field-label">
                  Full venue address <span className="text-ink-muted">(optional)</span>
                </label>
                <input
                  id="address"
                  type="text"
                  value={form.address}
                  onChange={onText('address')}
                  maxLength={240}
                  placeholder="Building, street, area, pin code"
                  className={inputClass(!!errors.address)}
                />
                <ErrorText message={errors.address} />
              </div>
            </FormSection>

            <FormSection step="3" title="Tickets and links" subtitle="How do people join?">
              <div className="grid gap-5 sm:grid-cols-2">
                <div data-field="priceType">
                  <span className="field-label">
                    Entry <span className="text-saffron-600">*</span>
                  </span>
                  <div className="flex gap-3">
                    {(['free', 'paid'] as const).map((p) => (
                      <label
                        key={p}
                        className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                          form.priceType === p
                            ? 'border-saffron-500 bg-saffron-50 text-saffron-800'
                            : 'border-ink/15 bg-white text-ink-soft hover:border-saffron-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name="priceType"
                          checked={form.priceType === p}
                          onChange={() => update('priceType', p)}
                          className="h-4 w-4 accent-saffron-600"
                        />
                        {p === 'free' ? 'Free entry' : 'Paid tickets'}
                      </label>
                    ))}
                  </div>
                  <ErrorText message={errors.priceType} />
                </div>
                {form.priceType === 'paid' && (
                  <div data-field="price">
                    <label htmlFor="price" className="field-label">
                      Ticket price in ₹ <span className="text-ink-muted">(optional)</span>
                    </label>
                    <input
                      id="price"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="1"
                      value={form.price}
                      onChange={onText('price')}
                      placeholder="e.g. 499"
                      className={inputClass(!!errors.price)}
                    />
                    <ErrorText message={errors.price} />
                  </div>
                )}
              </div>

              <div data-field="registrationUrl">
                <label htmlFor="registrationUrl" className="field-label">
                  Registration or ticket link <span className="text-ink-muted">(optional)</span>
                </label>
                <input
                  id="registrationUrl"
                  type="url"
                  inputMode="url"
                  value={form.registrationUrl}
                  onChange={onText('registrationUrl')}
                  placeholder="https://"
                  className={inputClass(!!errors.registrationUrl)}
                  aria-invalid={!!errors.registrationUrl}
                />
                <p className="field-hint">
                  Optional. If provided, it must start with http:// or https:// and is shown as the Register button.
                </p>
                <ErrorText message={errors.registrationUrl} />
              </div>

              <div data-field="imageUrl">
                <label htmlFor="imageUrl" className="field-label">
                  Event image URL <span className="text-ink-muted">(optional)</span>
                </label>
                <input
                  id="imageUrl"
                  type="url"
                  inputMode="url"
                  value={form.imageUrl}
                  onChange={onText('imageUrl')}
                  placeholder="https://example.com/banner.jpg"
                  className={inputClass(!!errors.imageUrl)}
                />
                <p className="field-hint">A wide image works best (1200 × 800 px or similar).</p>
                <ErrorText message={errors.imageUrl} />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div data-field="organizerWebsite">
                  <label htmlFor="organizerWebsite" className="field-label">
                    Organizer website <span className="text-ink-muted">(optional)</span>
                  </label>
                  <input
                    id="organizerWebsite"
                    type="url"
                    inputMode="url"
                    value={form.organizerWebsite}
                    onChange={onText('organizerWebsite')}
                    placeholder="https://"
                    className={inputClass(!!errors.organizerWebsite)}
                  />
                  <ErrorText message={errors.organizerWebsite} />
                </div>
                <div data-field="additionalInfo">
                  <label htmlFor="additionalInfo" className="field-label">
                    Additional information <span className="text-ink-muted">(optional)</span>
                  </label>
                  <input
                    id="additionalInfo"
                    type="text"
                    value={form.additionalInfo}
                    onChange={onText('additionalInfo')}
                    maxLength={1000}
                    placeholder="Accessibility, age limit, what to bring..."
                    className={inputClass(!!errors.additionalInfo)}
                  />
                  <ErrorText message={errors.additionalInfo} />
                </div>
              </div>
            </FormSection>

            <FormSection step="4" title="Contact and consent" subtitle="For moderation only">
              <div data-field="submitterEmail">
                <label htmlFor="submitterEmail" className="field-label">
                  Your email <span className="text-saffron-600">*</span>
                </label>
                <input
                  id="submitterEmail"
                  type="email"
                  inputMode="email"
                  value={form.submitterEmail}
                  onChange={onText('submitterEmail')}
                  placeholder="you@example.com"
                  className={inputClass(!!errors.submitterEmail)}
                  aria-invalid={!!errors.submitterEmail}
                  autoComplete="email"
                />
                <p className="field-hint">
                  Used only if a moderator needs to ask about this event. It is never shown on the public event page or
                  stored in event data files.
                </p>
                <ErrorText message={errors.submitterEmail} />
              </div>

              <div className="hidden" aria-hidden="true">
                <label htmlFor="website">Leave this field empty</label>
                <input
                  id="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website}
                  onChange={(e) => update('website', e.target.value)}
                />
              </div>

              <div data-field="consent">
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-ink/15 bg-cream p-4">
                  <input
                    type="checkbox"
                    checked={form.consent}
                    onChange={(e) => {
                      update('consent', e.target.checked);
                      setErrors((prev) => {
                        const next = { ...prev };
                        delete next.consent;
                        return next;
                      });
                    }}
                    className="mt-0.5 h-4 w-4 accent-saffron-600"
                    aria-invalid={!!errors.consent}
                  />
                  <span className="text-sm leading-relaxed text-ink-soft">
                    I confirm that this event is real, the details are accurate, and they can be listed publicly on
                    EventRadarIndia. I agree to the{' '}
                    <Link to="/guidelines" className="font-semibold text-saffron-700 underline">
                      community guidelines
                    </Link>
                    .
                  </span>
                </label>
                <ErrorText message={errors.consent} />
              </div>
            </FormSection>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <button type="submit" className="btn-primary px-8 py-3 text-base" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit event for review'}
                {!submitting && <ArrowRightIcon className="h-5 w-5" />}
              </button>
              <button type="button" onClick={onPreview} className="btn-outline">
                Preview
              </button>
            </div>
            <p className="text-xs leading-relaxed text-ink-muted">
              By submitting you agree to the community guidelines. Moderators can reject or request changes. Events
              normally go live within a few days.
            </p>
          </form>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-2xl border border-ink/10 bg-cream p-5">
              <h2 className="font-display text-lg font-semibold text-ink">How it works</h2>
              <ol className="mt-3 space-y-3 text-sm text-ink-soft">
                {[
                  'Fill this form. No account or login needed.',
                  'Our bot checks the details and opens a review request on GitHub.',
                  'A moderator checks accuracy, link and content.',
                  'Approved events go live on EventRadarIndia for free.',
                ].map((step, i) => (
                  <li key={step} className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-saffron-100 text-xs font-bold text-saffron-800">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>
            <div className="rounded-2xl border border-ink/10 bg-white p-5 text-xs leading-relaxed text-ink-muted">
              <p className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-ink">
                <CheckIcon className="h-4 w-4 text-green-600" /> Good submissions
              </p>
              <ul className="list-disc space-y-1.5 pl-4">
                <li>If you include a registration or ticket link, make sure it works.</li>
                <li>Write a clear description of at least 30 characters.</li>
                <li>Double-check dates, venue and city.</li>
                <li>Submit each event only once.</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-ink/10 bg-white p-5 text-xs leading-relaxed text-ink-muted">
              <p className="mb-1.5 text-sm font-semibold text-ink">Privacy</p>
              <p>
                Your email is used for moderation contact only. It is not published in event data files or on the
                public event page.{' '}
                {SUBMISSION_ENDPOINT
                  ? 'Your submission is sent to our intake service, which opens a review request.'
                  : 'Automatic intake is not configured on this copy, so the form falls back to opening a GitHub issue.'}
              </p>
            </div>
          </aside>
        </div>
      </section>

      {preview && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-4 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Event preview"
          onClick={() => setPreview(null)}
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-5 shadow-lift sm:p-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-ink">Preview</h2>
              <button type="button" onClick={() => setPreview(null)} className="btn-ghost px-3 py-1.5 text-xs">
                Close
              </button>
            </div>
            <div className="overflow-hidden rounded-2xl border border-ink/10">
              <div className="aspect-[16/9] bg-gradient-to-br from-saffron-100 via-cream to-saffron-200">
                {preview.imageUrl && isValidUrl(preview.imageUrl) ? (
                  <img src={preview.imageUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-4xl" aria-hidden>
                    {CATEGORIES.find((c) => c.name === preview.category)?.emoji ?? '📅'}
                  </div>
                )}
              </div>
              <div className="p-4">
                <div className="flex flex-wrap gap-2">
                  <span className="chip">{preview.category}</span>
                  <span className="chip">{preview.eventType === 'offline' ? 'In person' : preview.eventType}</span>
                  <span className="chip">{formatPrice(preview)}</span>
                </div>
                <h3 className="mt-3 font-display text-2xl font-semibold leading-snug text-ink">{preview.title}</h3>
                <p className="mt-2 text-sm text-ink-soft">
                  {formatEventDates(preview)}
                  {formatEventTime(preview) ? ` · ${formatEventTime(preview)}` : ''}
                </p>
                <p className="mt-1 text-sm text-ink-muted">
                  {preview.venue}, {preview.city}, {preview.state}
                </p>
                <p className="mt-3 line-clamp-4 text-sm leading-relaxed text-ink-soft">{preview.description}</p>
                <p className="mt-3 text-xs text-ink-muted">Organizer: {preview.organizer}</p>
              </div>
            </div>
            <p className="mt-3 text-xs text-ink-muted">
              This is how the event can appear on the site. A moderator reviews the real listing before publishing.
            </p>
            <button type="button" onClick={() => setPreview(null)} className="btn-primary mt-4 w-full">
              Looks good, back to the form
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function FormSection({
  step,
  title,
  subtitle,
  children,
}: {
  step: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="rounded-2xl border border-ink/10 bg-white p-5 shadow-card sm:p-6">
      <legend className="sr-only">{title}</legend>
      <div className="mb-5 flex items-start gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-saffron-600 text-sm font-bold text-white">
          {step}
        </span>
        <div>
          <h2 className="font-display text-xl font-semibold text-ink">{title}</h2>
          <p className="text-xs text-ink-muted">{subtitle}</p>
        </div>
      </div>
      <div className="space-y-5">{children}</div>
    </fieldset>
  );
}
