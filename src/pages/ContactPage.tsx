import { PageHero } from '../components/Section';
import { GITHUB_REPO_URL } from '../lib/config';
import { useSeo } from '../lib/seo';

export default function ContactPage() {
  useSeo({
    title: 'Contact — EventRadarIndia',
    description: 'How to contact EventRadarIndia: report a problem, suggest an improvement or contribute on GitHub.',
    path: '/contact',
  });

  return (
    <>
      <PageHero eyebrow="Contact" title="Get in touch">
        <p>
          EventRadarIndia has no office and no support queue. Everything runs in the open on GitHub, which keeps the
          project free and transparent.
        </p>
      </PageHero>

      <section className="container-page grid gap-5 py-10 sm:grid-cols-2 sm:py-14">
        <a
          href={`${GITHUB_REPO_URL}/issues/new/choose`}
          target="_blank"
          rel="noreferrer noopener"
          className="group rounded-2xl border border-ink/10 bg-white p-6 shadow-card transition hover:-translate-y-0.5 hover:border-saffron-400"
        >
          <h2 className="font-display text-2xl font-semibold text-ink group-hover:text-saffron-700">Report a problem</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Wrong event details, a broken registration link, or a suspicious listing? Open an issue with the report
            template.
          </p>
        </a>
        <a
          href={`${GITHUB_REPO_URL}/issues/new/choose`}
          target="_blank"
          rel="noreferrer noopener"
          className="group rounded-2xl border border-ink/10 bg-white p-6 shadow-card transition hover:-translate-y-0.5 hover:border-saffron-400"
        >
          <h2 className="font-display text-2xl font-semibold text-ink group-hover:text-saffron-700">Suggest an improvement</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Ideas for the website, new features, or a bug in the code? Open an issue on the repository.
          </p>
        </a>
        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noreferrer noopener"
          className="group rounded-2xl border border-ink/10 bg-white p-6 shadow-card transition hover:-translate-y-0.5 hover:border-saffron-400"
        >
          <h2 className="font-display text-2xl font-semibold text-ink group-hover:text-saffron-700">Contribute code or content</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Fork the repository, improve the site, or send a pull request with a new event. Read the README first.
          </p>
        </a>
        <a
          href={`${GITHUB_REPO_URL}/security/advisories/new`}
          target="_blank"
          rel="noreferrer noopener"
          className="group rounded-2xl border border-ink/10 bg-white p-6 shadow-card transition hover:-translate-y-0.5 hover:border-saffron-400"
        >
          <h2 className="font-display text-2xl font-semibold text-ink group-hover:text-saffron-700">Report a security issue</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Found a security problem? Use private vulnerability reporting on GitHub instead of a public issue.
          </p>
        </a>
      </section>
    </>
  );
}
