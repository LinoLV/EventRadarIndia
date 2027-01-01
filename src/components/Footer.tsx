import { Link } from 'react-router-dom';
import { GITHUB_REPO_URL } from '../lib/config';
import { Logo } from './Header';

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-ink/10 bg-cream">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-muted">
            India is happening. Find your next experience. EventRadarIndia is a free, community-powered guide to events
            across the country.
          </p>
          <p className="mt-4 text-xs leading-relaxed text-ink-muted">
            Event details are submitted by the community. Always verify details with the organizer before you travel or
            pay.
          </p>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold text-ink">Explore</h3>
          <ul className="space-y-2 text-sm text-ink-muted">
            <li>
              <Link className="hover:text-saffron-700" to="/events">
                Explore Events
              </Link>
            </li>
            <li>
              <Link className="hover:text-saffron-700" to="/map">
                India Map
              </Link>
            </li>
            <li>
              <Link className="hover:text-saffron-700" to="/cities">
                Cities
              </Link>
            </li>
            <li>
              <Link className="hover:text-saffron-700" to="/categories">
                Categories
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold text-ink">Community</h3>
          <ul className="space-y-2 text-sm text-ink-muted">
            <li>
              <Link className="hover:text-saffron-700" to="/about">
                About
              </Link>
            </li>
            <li>
              <Link className="hover:text-saffron-700" to="/submit">
                Submit an Event
              </Link>
            </li>
            <li>
              <Link className="hover:text-saffron-700" to="/guidelines">
                Community guidelines
              </Link>
            </li>
            <li>
              <Link className="hover:text-saffron-700" to="/report">
                Report an event
              </Link>
            </li>
            <li>
              <Link className="hover:text-saffron-700" to="/contact">
                Contact
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold text-ink">Open source</h3>
          <ul className="space-y-2 text-sm text-ink-muted">
            <li>
              <a className="hover:text-saffron-700" href={GITHUB_REPO_URL} target="_blank" rel="noreferrer noopener">
                GitHub repository
              </a>
            </li>
            <li>
              <a
                className="hover:text-saffron-700"
                href={`${GITHUB_REPO_URL}/issues`}
                target="_blank"
                rel="noreferrer noopener"
              >
                Issues and reports
              </a>
            </li>
            <li>
              <a
                className="hover:text-saffron-700"
                href={`${GITHUB_REPO_URL}/blob/main/LICENSE`}
                target="_blank"
                rel="noreferrer noopener"
              >
                License (MIT)
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-ink/10">
        <div className="container-page flex flex-col items-start justify-between gap-2 py-5 text-xs text-ink-muted sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} EventRadarIndia. Built by the community, for the community.</p>
          <p>Free to use. No account needed. No cookies.</p>
        </div>
      </div>
    </footer>
  );
}
