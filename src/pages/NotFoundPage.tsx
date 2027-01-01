import { Link } from 'react-router-dom';
import { ArrowRightIcon } from '../components/Icons';
import { useSeo } from '../lib/seo';

export default function NotFoundPage() {
  useSeo({
    title: 'Page not found',
    description: 'The page you are looking for does not exist on EventRadarIndia.',
    path: '/404',
    noindex: true,
  });

  return (
    <section className="container-page flex flex-col items-center py-24 text-center">
      <p className="eyebrow mb-3">404 · Page not found</p>
      <h1 className="font-display text-5xl font-semibold tracking-tight text-ink sm:text-6xl">
        This one is off the map.
      </h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-muted">
        The page may have moved, or the event may no longer be listed. Try the event explorer or head back home.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/events" className="btn-primary">
          Explore events <ArrowRightIcon className="h-4 w-4" />
        </Link>
        <Link to="/" className="btn-outline">
          Go to homepage
        </Link>
      </div>
    </section>
  );
}
