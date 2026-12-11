import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ArrowUpRight, LogIn, LogOut, Loader2, AlertCircle, LayoutDashboard } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useActiveSection } from '../../hooks/useActiveSection';
import { useAuth } from '../../context/AuthContext';

const NAV_ITEMS = [
  { label: 'Home', type: 'home', path: '/' },
  { label: 'Compare Rates', type: 'route', path: '/compare' },
  { label: 'How It Works', type: 'section', sectionId: 'how-it-works' },
  { label: 'Courier Companies', type: 'section', sectionId: 'courier-companies' },
  { label: 'About Us', type: 'route', path: '/about' },
];

export default function Navbar({ onFocusCalculator }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, profile, isAuthenticated, signOut, authNotice, clearAuthNotice } = useAuth();
  const { activeSectionId, lockToSection } = useActiveSection({
    pathname: location.pathname,
    hash: location.hash,
    navHeightOffset: 88,
  });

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
      lockToSection('hero');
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
    const localTarget = document.getElementById(sectionId);
    if (localTarget) {
      lockToSection(sectionId);
      localTarget.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (location.pathname === '/' && location.hash !== `#${sectionId}`) {
        navigate(`/#${sectionId}`);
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

  const handleLogout = async () => {
    setIsLoggingOut(true);
    await signOut();
    setIsLoggingOut(false);
    setMobileOpen(false);
  };

  const isActiveRoute = (item) => {
    if (location.pathname === '/') {
      if (item.type === 'home') return activeSectionId === 'hero';
      if (item.type === 'section') return activeSectionId === item.sectionId;
      if (item.path === '/about') return activeSectionId === 'about-us';
      return false;
    }
    if (location.pathname === '/about') {
      if (item.type === 'section' && item.sectionId === 'how-it-works') {
        return activeSectionId === 'how-it-works';
      }
      if (item.path === '/about') {
        return activeSectionId !== 'how-it-works';
      }
      return false;
    }
    if (item.type === 'route') return location.pathname === item.path;
    return false;
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled || location.pathname !== '/'
          ? 'border-b border-white/10 bg-[#101C2C]/95 backdrop-blur-md'
          : 'bg-gradient-to-b from-[#101C2C]/90 to-transparent'
      }`}
    >
      <nav
        aria-label="Primary Navigation"
        className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8"
      >
        <Link
          to="/"
          onClick={handleHomeClick}
          className="shrink-0 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          aria-label="Shipora Home"
        >
          <BrandLogo size="nav" />
        </Link>

        {/* Desktop Links */}
        <div className="hidden items-center gap-7 lg:flex">
          {NAV_ITEMS.map((item) => {
            const active = isActiveRoute(item);
            const ariaCurrent = active
              ? item.type === 'section'
                ? 'location'
                : 'page'
              : undefined;
            const linkClass = `relative py-1 text-sm font-medium transition-colors duration-200 focus:outline-none focus-visible:text-[#2563EB] focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101C2C] rounded-sm after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:rounded-full after:bg-[#2563EB] after:transition-all after:duration-250 after:ease-out motion-reduce:after:transition-none ${
              active
                ? 'text-white font-semibold after:opacity-100 after:scale-x-100'
                : 'text-slate-300 hover:text-white after:opacity-0 after:scale-x-0 hover:after:opacity-100 hover:after:scale-x-100'
            }`;

            if (item.type === 'home') {
              return (
                <a
                  key={item.label}
                  href="/"
                  onClick={handleHomeClick}
                  aria-current={ariaCurrent}
                  className={linkClass}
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
                  aria-current={ariaCurrent}
                  className={linkClass}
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
                aria-current={ariaCurrent}
                className={linkClass}
              >
                {item.label}
              </a>
            );
          })}
        </div>

        {/* Desktop Auth / Primary Actions */}
        <div className="hidden items-center gap-3 lg:flex">
          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                title={`Open Dashboard (${user?.email || 'Signed in'})`}
                aria-label="Open User Dashboard"
                className={`inline-flex max-w-[190px] items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                  location.pathname === '/dashboard'
                    ? 'border-[#2563EB] bg-[#2563EB]/20 text-white'
                    : 'border-white/15 bg-white/5 text-slate-200 hover:border-[#2563EB]/70 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#20C997]" aria-hidden="true" />
                <LayoutDashboard className="h-3.5 w-3.5 shrink-0 text-slate-300" aria-hidden="true" />
                <span className="truncate">{profile?.full_name || user?.email || 'Dashboard'}</span>
              </Link>
              <button
                type="button"
                disabled={isLoggingOut}
                onClick={handleLogout}
                className="shipora-btn-secondary inline-flex items-center gap-1.5 rounded-full border border-white/20 px-4 py-2 text-sm font-medium text-slate-200 hover:border-[#2563EB]/70 hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101C2C] disabled:opacity-60 cursor-pointer"
              >
                {isLoggingOut ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <LogOut className="shipora-btn-icon h-4 w-4" aria-hidden="true" />
                )}
                Logout
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className={`shipora-btn-secondary inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101C2C] ${
                location.pathname === '/login'
                  ? 'border-[#2563EB] bg-[#2563EB]/20 text-white'
                  : 'border-white/20 text-slate-200 hover:border-[#2563EB]/70 hover:bg-white/10 hover:text-white'
              }`}
            >
              <LogIn className="shipora-btn-icon h-4 w-4" aria-hidden="true" />
              Login
            </Link>
          )}
          <button
            type="button"
            onClick={handleGetStarted}
            className="shipora-btn-primary inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-[#2563EB]/25 hover:bg-[#1D4ED8] focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#101C2C] cursor-pointer"
          >
            Get Started
            <ArrowUpRight className="shipora-btn-arrow h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Mobile Hamburger Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation-drawer"
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          className="inline-flex shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 p-2.5 text-white transition-colors hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] lg:hidden cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          id="mobile-navigation-drawer"
          className="border-t border-white/10 bg-[#101C2C]/98 px-4 pb-6 pt-4 backdrop-blur-xl lg:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = isActiveRoute(item);
              const ariaCurrent = active
                ? item.type === 'section'
                  ? 'location'
                  : 'page'
                : undefined;
              const mobileLinkClass = `rounded-xl px-3 py-2.5 text-base font-medium transition-colors duration-200 ${
                active
                  ? 'bg-[#2563EB]/20 text-white border-l-2 border-[#2563EB]'
                  : 'text-slate-200 hover:bg-white/5 hover:text-white'
              }`;

              if (item.type === 'home') {
                return (
                  <a
                    key={item.label}
                    href="/"
                    onClick={handleHomeClick}
                    aria-current={ariaCurrent}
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
                    aria-current={ariaCurrent}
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
                  aria-current={ariaCurrent}
                  className={mobileLinkClass}
                >
                  {item.label}
                </a>
              );
            })}
          </div>
          {isAuthenticated && (
            <Link
              to="/dashboard"
              onClick={() => setMobileOpen(false)}
              className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:border-[#2563EB]/60 hover:bg-white/10 hover:text-white"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#20C997]" aria-hidden="true" />
                <span className="truncate">{profile?.full_name || user?.email || 'Dashboard'}</span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 text-[#20C997]">
                <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                Dashboard
              </span>
            </Link>
          )}
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
            {isAuthenticated ? (
              <button
                type="button"
                disabled={isLoggingOut}
                onClick={handleLogout}
                className="shipora-btn-secondary inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/20 px-4 py-2.5 text-sm font-semibold text-white hover:border-[#2563EB]/70 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] disabled:opacity-60 cursor-pointer"
              >
                {isLoggingOut ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <LogOut className="shipora-btn-icon h-4 w-4" aria-hidden="true" />
                )}
                Logout
              </button>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="shipora-btn-secondary inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/20 px-4 py-2.5 text-sm font-semibold text-white hover:border-[#2563EB]/70 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              >
                <LogIn className="shipora-btn-icon h-4 w-4" aria-hidden="true" />
                Login
              </Link>
            )}
            <button
              type="button"
              onClick={handleGetStarted}
              className="shipora-btn-primary inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] focus:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
            >
              Get Started
              <ArrowUpRight className="shipora-btn-arrow h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
      {isAuthenticated && authNotice && (
        <div
          role="status"
          className="border-t border-amber-400/20 bg-amber-500/10 px-4 py-2 text-xs text-amber-100 sm:px-6 lg:px-8"
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
              <span>{authNotice}</span>
            </span>
            <button
              type="button"
              onClick={clearAuthNotice}
              aria-label="Dismiss notice"
              className="rounded p-1 text-amber-200 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
