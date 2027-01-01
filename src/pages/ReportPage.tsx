import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PageHero } from '../components/Section';
import { AlertIcon, ArrowRightIcon, FlagIcon } from '../components/Icons';
import { ALL_EVENTS, getEventById } from '../lib/events';
import { GITHUB_REPO_URL, REPO } from '../lib/config';
import { openExternal } from '../lib/api';
import { useSeo } from '../lib/seo';

const REASONS = [
  'Incorrect details (date, venue, price or organizer)',
  'Broken or misleading registration link',
  'The event was cancelled or postponed',
  'Spam, fraud or a suspicious listing',
  'Duplicate listing',
  'Something else',
];

export default function ReportPage() {
  const [params] = useSearchParams();
  const initialEvent = params.get('event') ?? '';
  const [eventId, setEventId] = useState(getEventById(initialEvent) ? initialEvent : '');
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState('');
  const [error, setError] = useState('');
  const [reportUrl, setReportUrl] = useState('');

  useSeo({
    title: 'Report an Event — EventRadarIndia',
    description: 'Report incorrect, cancelled, suspicious or spam events listed on EventRadarIndia.',
    path: '/report',
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (!eventId && details.trim().length < 10) {
      setError('Choose the event, or describe the problem in the details box.');
      return;
    }
    if (details.trim().length < 10) {
      setError('Describe the problem in a few words so moderators can check it.');
      return;
    }
    const event = getEventById(eventId);
    const title = event ? `[Event Report] ${event.title} - ${event.city}` : '[Event Report] Website listing issue';
    const body = [
      '## Event report',
      '',
      `- **Event:** ${event ? `${event.title} (${event.city})` : 'Not selected'}`,
      `- **Event ID:** ${event ? event.id : 'N/A'}`,
      `- **Reason:** ${reason}`,
      '',
      '### Details',
      '',
      details.trim().slice(0, 2000),
      '',
      '_This issue is public. Do not include private information._',
      '',
    ].join('\n');
    const url = `https://github.com/${REPO}/issues/new?${new URLSearchParams({ title, body, labels: 'report' }).toString()}`;
    setReportUrl(url);
    openExternal(url);
  }

  const events = [...ALL_EVENTS].sort((a, b) => a.title.localeCompare(b.title));

  return (
    <>
      <PageHero eyebrow="Community" title="Report an event">
        <p>
          Found wrong details, a broken link, a cancelled event or a suspicious listing? Tell the moderators. Reports
          are public GitHub issues, so do not include private information.
        </p>
      </PageHero>

      <section className="container-page grid gap-8 py-10 lg:grid-cols-[1fr_320px] sm:py-14">
        <form onSubmit={onSubmit} className="space-y-5 rounded-2xl border border-ink/10 bg-white p-5 shadow-card sm:p-6" noValidate>
          <div>
            <label htmlFor="report-event" className="field-label">
              Which event?
            </label>
            <select id="report-event" value={eventId} onChange={(e) => setEventId(e.target.value)} className="field-input">
              <option value="">Not listed / other problem</option>
              {events.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.title} — {e.city}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="field-label">What is wrong?</span>
            <div className="space-y-1.5">
              {REASONS.map((r) => (
                <label key={r} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm text-ink-soft hover:bg-cream">
                  <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} className="h-4 w-4 accent-saffron-600" />
                  {r}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="report-details" className="field-label">
              Details
            </label>
            <textarea
              id="report-details"
              rows={4}
              maxLength={2000}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="What exactly is wrong? Add links or the correct details if you have them."
              className="field-input"
            />
          </div>

          {error && (
            <p className="field-error" role="alert">
              <AlertIcon className="mt-px h-3.5 w-3.5 shrink-0" /> {error}
            </p>
          )}

          <button type="submit" className="btn-primary">
            <FlagIcon className="h-4 w-4" /> Open report on GitHub
            <ArrowRightIcon className="h-4 w-4" />
          </button>

          {reportUrl && (
            <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-900">
              <p className="font-semibold">Report ready.</p>
              <p className="mt-1">
                A new tab opened with your report. If it did not,{' '}
                <a href={reportUrl} target="_blank" rel="noreferrer noopener" className="font-semibold underline">
                  open the report on GitHub
                </a>
                .
              </p>
            </div>
          )}
          <p className="text-xs leading-relaxed text-ink-muted">
            Reports open a public GitHub issue, so GitHub may ask you to sign in. This is only for reports; submitting
            an event does not need a GitHub account.
          </p>
        </form>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-ink/10 bg-cream p-5 text-sm text-ink-soft">
            <h2 className="font-display text-lg font-semibold text-ink">What happens next</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-ink-soft">
              <li>The report becomes a public issue on the repository.</li>
              <li>A moderator checks the event and the organizer&apos;s page.</li>
              <li>We correct or remove the listing if needed.</li>
            </ol>
          </div>
          <div className="rounded-2xl border border-ink/10 bg-white p-5 text-xs leading-relaxed text-ink-muted">
            <p className="mb-1.5 text-sm font-semibold text-ink">Organizer of this event?</p>
            <p>
              Send a correction through the{' '}
              <Link to="/submit" className="font-semibold text-saffron-700 underline">
                Submit an Event
              </Link>{' '}
              form, or comment on the event&apos;s pull request on{' '}
              <a href={GITHUB_REPO_URL} target="_blank" rel="noreferrer noopener" className="font-semibold text-saffron-700 underline">
                GitHub
              </a>
              .
            </p>
          </div>
        </aside>
      </section>
    </>
  );
}
