import { Link } from 'react-router-dom';
import { PageHero, SectionHeading } from '../components/Section';
import { GITHUB_REPO_URL } from '../lib/config';
import { useSeo } from '../lib/seo';

export default function AboutPage() {
  useSeo({
    title: 'About EventRadarIndia — A Community-Powered Events Platform',
    description:
      'EventRadarIndia is a free, open-source and community-powered events discovery platform for India. No accounts, no ads, no tracking. Anyone can submit events.',
    path: '/about',
  });

  return (
    <>
      <PageHero eyebrow="About" title="India is happening. We help you find it.">
        <p>
          EventRadarIndia is a free, community-powered guide to events across India. It is built and maintained in the
          open on GitHub.
        </p>
      </PageHero>

      <section className="container-page py-10 sm:py-14">
        <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
          <div className="prose-copy max-w-2xl">
            <h2>Why we built this</h2>
            <p>
              Great events happen every week in India: a classical concert in Chennai, a hackathon in Hyderabad, a food
              fair in Kochi, a stand-up night in Pune. Too often, people hear about them after they are over, usually
              on social media, a fixed list of big cities, or paid ticketing sites.
            </p>
            <p>
              EventRadarIndia brings these events into one calm, fast, free place. Anyone can discover events. Anyone
              can add one. No account, no login and no cost.
            </p>

            <h2>How it works</h2>
            <ul>
              <li>
                <strong>Discover:</strong> Browse every published event, search, and filter by city, state, category,
                date, price and event type.
              </li>
              <li>
                <strong>Submit:</strong> Fill one short form on the <Link className="font-semibold text-saffron-700 underline" to="/submit">Submit an Event</Link> page. You do not need an account.
              </li>
              <li>
                <strong>Review:</strong> Your submission becomes a pull request on GitHub. Automated checks validate
                the fields, dates and links, then a human moderator reviews it.
              </li>
              <li>
                <strong>Publish:</strong> When a moderator approves and merges the pull request, the event goes live on
                this website.
              </li>
            </ul>
            <p>
              Every event on this site has passed a human review. Events waiting for review never appear on the public
              website.
            </p>

            <h2>Open source and free</h2>
            <p>
              The whole platform is open source. The website is static files hosted on GitHub Pages, event data is
              stored in JSON files in the repository, and the review process uses GitHub pull requests. There is no
              database, no paid service and no advertising.
            </p>
            <p>
              Read the code, report bugs or improve the project on the{' '}
              <a className="font-semibold text-saffron-700 underline" href={GITHUB_REPO_URL} target="_blank" rel="noreferrer noopener">
                GitHub repository
              </a>
              .
            </p>

            <h2>Community and trust</h2>
            <p>
              Events are submitted by the community. We review every submission, but we cannot guarantee that an event
              runs exactly as described. Always check the details with the organizer before you travel or pay.
            </p>
            <p>
              Read our <Link className="font-semibold text-saffron-700 underline" to="/guidelines">community guidelines</Link>{' '}
              and learn how to <Link className="font-semibold text-saffron-700 underline" to="/report">report an event</Link>.
            </p>
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-ink/10 bg-cream p-5">
              <SectionHeading eyebrow="At a glance" title="EventRadarIndia" />
              <dl className="space-y-3 text-sm">
                {[
                  ['Cost', 'Free for visitors and organizers'],
                  ['Accounts', 'None needed'],
                  ['Data', 'Public JSON files in GitHub'],
                  ['Review', 'Automated checks + human moderator'],
                  ['Hosting', 'GitHub Pages'],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{k}</dt>
                    <dd className="text-ink-soft">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="rounded-2xl border border-ink/10 bg-white p-5 text-sm text-ink-soft shadow-card">
              <p className="font-semibold text-ink">Privacy first</p>
              <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                No accounts, no cookies, no invasive tracking. Submit your email for moderation contact only; it is
                never published in event data.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
