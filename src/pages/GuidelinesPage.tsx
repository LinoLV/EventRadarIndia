import { Link } from 'react-router-dom';
import { PageHero } from '../components/Section';
import { AlertIcon, CheckIcon } from '../components/Icons';
import { useSeo } from '../lib/seo';

const RULES = [
  {
    title: 'Submit only real events',
    body: 'The event must exist and have a real date, venue or online platform, and organizer. Do not submit ideas, announced-only rumours, or things you are not sure about.',
  },
  {
    title: 'No fraudulent events',
    body: 'Do not submit fake events, charity scams, pyramid schemes, unlicensed financial offers, or anything designed to deceive visitors.',
  },
  {
    title: 'No misleading registration links',
    body: 'If a registration link is provided, it must lead to the event page or the organizer\u2019s official ticket page. No link shorteners that hide the destination, no redirects to unrelated offers.',
  },
  {
    title: 'No spam',
    body: 'One event per submission. No repeated posting, no mass listings of unrelated products or services, no adult or illegal content.',
  },
  {
    title: 'No duplicate submissions',
    body: 'Search the site first. If your event is already listed, do not submit it again. A moderator can update or remove the existing listing.',
  },
  {
    title: 'Organizers must provide accurate information',
    body: 'Dates, times, venue, prices and the organizer name must be correct and should match the registration page. Events that change should be reported so we can update them.',
  },
  {
    title: 'Respect the community',
    body: 'Write a clear, helpful description. Do not include hate speech, personal attacks or private information about other people.',
  },
  {
    title: 'Admins decide',
    body: 'Moderators reserve the right to reject, edit or remove any submission that breaks these guidelines, without notice. Repeated abuse may be reported to GitHub.',
  },
];

export default function GuidelinesPage() {
  useSeo({
    title: 'Community Guidelines — EventRadarIndia',
    description:
      'Community guidelines for EventRadarIndia: submit only real events, no fraud, no misleading registration links, no spam, no duplicates, accurate information.',
    path: '/guidelines',
  });

  return (
    <>
      <PageHero eyebrow="Community" title="Community guidelines">
        <p>
          EventRadarIndia works because people trust the events listed here. These rules keep the platform useful for
          everyone. By submitting an event, you agree to them.
        </p>
      </PageHero>

      <section className="container-page py-10 sm:py-14">
        <div className="grid gap-4 sm:grid-cols-2">
          {RULES.map((rule, i) => (
            <div key={rule.title} className="rounded-2xl border border-ink/10 bg-white p-5 shadow-card">
              <div className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-saffron-50 text-sm font-bold text-saffron-700">
                  {i + 1}
                </span>
                <div>
                  <h2 className="font-display text-xl font-semibold text-ink">{rule.title}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{rule.body}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-ink/10 bg-cream p-6">
            <p className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
              <CheckIcon className="h-5 w-5 text-green-600" /> What happens after you submit
            </p>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-soft">
              <li>Automated checks validate the required fields, dates, links and duplicates.</li>
              <li>A moderator reviews the event on GitHub before it can be published.</li>
              <li>Approved and merged events appear on the public website.</li>
              <li>A moderator may request changes or reject the submission.</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6">
            <p className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
              <AlertIcon className="h-5 w-5 text-amber-600" /> Disclaimer
            </p>
            <p className="mt-3 text-sm leading-relaxed text-amber-900">
              Event details are submitted by the community. EventRadarIndia does not organize or sell tickets for these
              events. Always verify the date, venue, price and organizer with the official source before you go or pay.
            </p>
            <p className="mt-3 text-sm text-amber-900">
              Found something wrong?{' '}
              <Link to="/report" className="font-semibold underline">
                Report an event
              </Link>
              .
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
