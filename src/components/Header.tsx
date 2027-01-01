import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { CloseIcon, MenuIcon } from './Icons';

const NAV = [
  { to: '/events', label: 'Explore Events' },
  { to: '/map', label: 'India Map' },
  { to: '/cities', label: 'Cities' },
  { to: '/categories', label: 'Categories' },
];

export function Logo() {
  return (
    <Link to="/" className="group flex items-center gap-2.5" aria-label="EventRadarIndia home">
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-saffron-600 text-white shadow-sm transition group-hover:bg-saffron-700">
        <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
          <circle cx="16" cy="16" r="11" opacity="0.55" />
          <circle cx="16" cy="16" r="5.5" />
          <circle cx="16" cy="16" r="1.6" fill="currentColor" stroke="none" />
        </svg>
      </span>
      <span className="font-display text-[1.35rem] font-semibold leading-none tracking-tight text-ink">
        EventRadar<span className="text-saffron-600">India</span>
      </span>
    </Link>
  );
}

export default function Header() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper/90 backdrop-blur-md">
      <div className="container-page flex h-16 items-center justify-between gap-4 md:h-[72px]">
        <Logo />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `rounded-full px-4 py-2 text-sm font-medium transition ${
                  isActive ? 'bg-saffron-50 text-saffron-700' : 'text-ink-soft hover:bg-ink/5 hover:text-ink'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link to="/submit" className="btn-primary hidden sm:inline-flex">
            Submit an Event
          </Link>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-ink/10 text-ink md:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-ink/10 bg-paper md:hidden">
          <nav className="container-page flex flex-col py-3" aria-label="Mobile">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-saffron-50 text-saffron-700' : 'text-ink-soft'}`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <NavLink to="/about" className="rounded-xl px-3 py-2.5 text-sm font-medium text-ink-soft">
              About
            </NavLink>
            <Link to="/submit" className="btn-primary mt-3">
              Submit an Event
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
