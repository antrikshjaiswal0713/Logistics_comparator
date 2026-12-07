import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ArrowUpRight, LogIn } from 'lucide-react';
import BrandLogo from './BrandLogo';

const NAV_ITEMS = [
  { label: 'Home', type: 'home', path: '/' },
  { label: 'Compare Rates', type: 'route', path: '/compare' },
  { label: 'How It Works', type: 'section', sectionId: 'how-it-works' },
  { label: 'Courier Partners', type: 'section', sectionId: 'courier-partners' },
  { label: 'About Us', type: 'section', sectionId: 'about-us' },
];

export default function Navbar({ onFocusCalculator }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search, location.hash]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleHomeClick = (e) => {
    e.preventDefault();
    setMobileOpen(false);
    if (location.pathname === '/') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (location.hash) {
        navigate('/', { replace: true });
      }
    } else {
      navigate('/');
    }
  };

  const handleSectionClick = (e, sectionId) => {
    e.preventDefault();
    setMobileOpen(false);
    if (location.pathname === '/') {
      const target = document.getElementById(sectionId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else {
      navigate(`/#${sectionId}`);
    }
  };

  const handleGetStarted = () => {
    setMobileOpen(false);
    if (onFocusCalculator) {
      onFocusCalculator();
      return;
    }
    if (location.pathname === '/' || location.pathname === '/compare') {
      const calcEl =
        document.getElementById('compare-rates') || document.getElementById('calculator');
      if (calcEl) {
        calcEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      const input = document.getElementById('pickup-pin');
      setTimeout(() => input?.focus(), 350);
    } else {
      navigate('/#compare-rates', { state: { focusCalculator: true } });
    }
  };

  const isActiveRoute = (item) => {
    if (item.type === 'home') return location.pathname === '/' && !location.hash;
    if (item.type === 'route') return location.pathname === item.path;
    return location.pathname === '/' && location.hash === `#${item.sectionId}`;
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled || location.pathname !== '/'
          ? 'border-b border-white/10 bg-[#0B0B0B]/95 backdrop-blur-md'
          : 'bg-gradient-to-b from-[#0B0B0B]/88 to-transparent'
      }`}
    >
      <nav
        aria-label="Primary Navigation"
        className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8"
      >
        <Link
          to="/"
          onClick={handleHomeClick}
          className="rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF572F]"
          aria-label="RatePulse Home"
        >
          <BrandLogo />
        </Link>

        {/* Desktop Links */}
        <div className="hidden items-center gap-7 lg:flex">
          {NAV_ITEMS.map((item) => {
            const active = isActiveRoute(item);
            const linkClass = `text-sm font-medium transition-colors focus:outline-none focus-visible:text-[#FF572F] ${
              active ? 'text-[#FF572F]' : 'text-neutral-300 hover:text-white'
            }`;

            if (item.type === 'home') {
              return (
                <a key={item.label} href="/" onClick={handleHomeClick} className={linkClass}>
                  {item.label}
                </a>
              );
            }

            if (item.type === 'route') {
              return (
                <Link key={item.label} to={item.path} className={linkClass}>
                  {item.label}
                </Link>
              );
            }

            return (
              <a
                key={item.label}
                href={`/#${item.sectionId}`}
                onClick={(e) => handleSectionClick(e, item.sectionId)}
                className={linkClass}
              >
                {item.label}
              </a>
            );
          })}
        </div>

        {/* Desktop Auth / Primary Actions */}
        <div className="hidden items-center gap-3 lg:flex">
          <Link
            to="/login"
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF572F] ${
              location.pathname === '/login'
                ? 'border-[#FF572F] bg-[#FF572F]/15 text-white'
                : 'border-white/15 text-neutral-200 hover:border-white/35 hover:bg-white/5 hover:text-white'
            }`}
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            Login
          </Link>
          <button
            type="button"
            onClick={handleGetStarted}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FF572F] px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-[#FF572F]/25 transition-all hover:bg-[#E54822] hover:shadow-[#FF572F]/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
          >
            Get Started
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Mobile Hamburger Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation-drawer"
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 p-2.5 text-white transition-colors hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF572F] lg:hidden cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          id="mobile-navigation-drawer"
          className="border-t border-white/10 bg-[#0B0B0B]/98 px-4 pb-6 pt-4 backdrop-blur-xl lg:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = isActiveRoute(item);
              const mobileLinkClass = `rounded-xl px-3 py-2.5 text-base font-medium transition-colors ${
                active
                  ? 'bg-white/10 text-[#FF572F]'
                  : 'text-neutral-200 hover:bg-white/5 hover:text-white'
              }`;

              if (item.type === 'home') {
                return (
                  <a
                    key={item.label}
                    href="/"
                    onClick={handleHomeClick}
                    className={mobileLinkClass}
                  >
                    {item.label}
                  </a>
                );
              }

              if (item.type === 'route') {
                return (
                  <Link
                    key={item.label}
                    to={item.path}
                    onClick={() => setMobileOpen(false)}
                    className={mobileLinkClass}
                  >
                    {item.label}
                  </Link>
                );
              }

              return (
                <a
                  key={item.label}
                  href={`/#${item.sectionId}`}
                  onClick={(e) => handleSectionClick(e, item.sectionId)}
                  className={mobileLinkClass}
                >
                  {item.label}
                </a>
              );
            })}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/20 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Login
            </Link>
            <button
              type="button"
              onClick={handleGetStarted}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FF572F] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#E54822] cursor-pointer"
            >
              Get Started
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
