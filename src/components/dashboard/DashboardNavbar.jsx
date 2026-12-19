import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Calculator,
  UserCheck,
  Home,
  RefreshCw,
  LogOut,
  ChevronDown,
  Menu,
  X,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import BrandLogo from '../layout/BrandLogo';

function getInitials(fullName, email) {
  const source = String(fullName || '').trim();
  if (source) {
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }
  const mail = String(email || '').trim();
  return mail ? mail.slice(0, 2).toUpperCase() : 'SH';
}

const DASHBOARD_NAV_ITEMS = [
  { id: 'overview', label: 'Overview', type: 'tab', icon: LayoutDashboard },
  { id: 'shipments', label: 'My Shipments', type: 'tab', icon: Package },
  { id: 'calculator', label: 'Rate Calculator', type: 'route', to: '/compare', icon: Calculator },
  { id: 'profile', label: 'My Profile', type: 'tab', icon: UserCheck },
];

export default function DashboardNavbar({
  activeTab,
  onSelectTab,
  user,
  profile,
  onLogout,
  onRefreshProfile,
  isRefreshingProfile = false,
  authNotice = '',
  onClearAuthNotice,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const menuRef = useRef(null);

  const fallbackMetaName =
    user?.user_metadata?.full_name || user?.user_metadata?.name;
  const displayName =
    profile?.full_name || fallbackMetaName || user?.email || 'Shipora Account';
  const displayEmail = profile?.email || user?.email || '';
  const initials = getInitials(profile?.full_name || fallbackMetaName, displayEmail);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleTabClick = (tabId) => {
    onSelectTab(tabId);
    setMenuOpen(false);
    setMobileOpen(false);
  };

  const handleLogoutClick = async () => {
    setIsLoggingOut(true);
    await onLogout();
    setIsLoggingOut(false);
    setMenuOpen(false);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-[#F1F5F9]/90 backdrop-blur-md">
      <nav
        aria-label="Dashboard Navigation"
        className="mx-auto flex w-full max-w-7xl xl:max-w-[1400px] items-center justify-between gap-3 px-4 py-2.5 sm:gap-4 sm:px-6 sm:py-3.5 lg:px-8"
      >
        {/* Left: Shipora Brand Pill */}
        <Link
          to="/"
          aria-label="Back to Shipora Home"
          className="inline-flex shrink-0 items-center rounded-full border border-slate-200/90 bg-white px-2.5 py-1 shadow-sm transition-shadow hover:shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] sm:px-3.5 sm:py-1.5"
        >
          <BrandLogo dark size="nav" />
        </Link>

        {/* Center: Pill Segmented Navigation (Desktop) */}
        <div className="hidden items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/75 p-1.5 shadow-sm lg:flex">
          {DASHBOARD_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.type === 'tab' && activeTab === item.id;

            if (item.type === 'route') {
              return (
                <Link
                  key={item.id}
                  to={item.to}
                  className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#101C2C] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                >
                  <Icon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer ${
                  isActive
                    ? 'bg-[#101C2C] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#101C2C]'
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${isActive ? 'text-[#20C997]' : 'text-slate-500'}`}
                  aria-hidden="true"
                />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Right: Quick Utilities + Avatar Menu (Desktop) */}
        <div className="hidden items-center gap-2.5 lg:flex">
          <Link
            to="/"
            title="Public Homepage"
            aria-label="Open Shipora public homepage"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200/90 bg-white text-slate-600 shadow-sm transition-colors hover:border-[#2563EB]/40 hover:text-[#2563EB] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={onRefreshProfile}
            disabled={isRefreshingProfile}
            title="Refresh profile from Supabase"
            aria-label="Refresh profile from Supabase"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200/90 bg-white text-slate-600 shadow-sm transition-colors hover:border-[#2563EB]/40 hover:text-[#2563EB] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw
              className={`h-4 w-4 ${isRefreshingProfile ? 'animate-spin text-[#2563EB]' : ''}`}
              aria-hidden="true"
            />
          </button>

          {/* Account / Avatar Dropdown */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="inline-flex items-center gap-2.5 rounded-full border border-slate-200/90 bg-white py-1.5 pl-1.5 pr-3 shadow-sm transition-all hover:border-slate-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer"
            >
              <span className="relative inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#101C2C] text-xs font-bold text-white">
                {initials}
                <span
                  className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#20C997]"
                  aria-hidden="true"
                />
              </span>
              <span className="max-w-[130px] truncate text-xs font-semibold text-[#101C2C]">
                {displayName}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-slate-500 transition-transform ${
                  menuOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-64 origin-top-right rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/10"
              >
                <div className="border-b border-slate-100 px-3 py-2.5">
                  <p className="truncate text-sm font-bold text-[#101C2C]">{displayName}</p>
                  {displayEmail && (
                    <p className="truncate text-xs text-slate-500">{displayEmail}</p>
                  )}
                </div>

                <div className="py-1.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleTabClick('overview')}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#101C2C] cursor-pointer"
                  >
                    <LayoutDashboard className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                    Overview
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleTabClick('profile')}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#101C2C] cursor-pointer"
                  >
                    <UserCheck className="h-4 w-4 text-[#20C997]" aria-hidden="true" />
                    My Profile
                  </button>
                  <Link
                    to="/compare"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#101C2C]"
                  >
                    <Calculator className="h-4 w-4 text-[#FF8A24]" aria-hidden="true" />
                    Rate Calculator
                  </Link>
                </div>

                <div className="border-t border-slate-100 pt-1.5">
                  <button
                    type="button"
                    role="menuitem"
                    disabled={isLoggingOut}
                    onClick={handleLogoutClick}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60 cursor-pointer"
                  >
                    {isLoggingOut ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                    )}
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Menu Toggle */}
        <div className="flex items-center gap-2 lg:hidden">
          <span className="relative inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#101C2C] text-xs font-bold text-white shadow-sm sm:h-9 sm:w-9">
            {initials}
            <span
              className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#20C997]"
              aria-hidden="true"
            />
          </span>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="dashboard-mobile-drawer"
            aria-label={mobileOpen ? 'Close dashboard menu' : 'Open dashboard menu'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#101C2C] shadow-sm transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] sm:h-10 sm:w-10 cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          id="dashboard-mobile-drawer"
          className="border-t border-slate-200 bg-white px-4 pb-4 pt-3 shadow-lg sm:pb-5 sm:pt-4 lg:hidden"
        >
          <div className="mb-3 flex items-center gap-3 rounded-2xl border border-slate-100 bg-[#F1F5F9] p-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#101C2C] text-xs font-bold text-white">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-[#101C2C]">{displayName}</p>
              {displayEmail && (
                <p className="truncate text-xs text-slate-500">{displayEmail}</p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            {DASHBOARD_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = item.type === 'tab' && activeTab === item.id;

              if (item.type === 'route') {
                return (
                  <Link
                    key={item.id}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Icon className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                    {item.label}
                  </Link>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabClick(item.id)}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold cursor-pointer ${
                    isActive
                      ? 'bg-[#101C2C] text-white'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${isActive ? 'text-[#20C997]' : 'text-slate-500'}`}
                    aria-hidden="true"
                  />
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-[#101C2C] hover:bg-slate-50"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              Home
            </Link>
            <button
              type="button"
              disabled={isLoggingOut}
              onClick={handleLogoutClick}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60 cursor-pointer"
            >
              {isLoggingOut ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <LogOut className="h-4 w-4" aria-hidden="true" />
              )}
              Logout
            </button>
          </div>
        </div>
      )}

      {/* Non-blocking Profile/Auth Notice */}
      {authNotice && (
        <div
          role="status"
          className="border-t border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900 sm:px-6 lg:px-8"
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
              <span>{authNotice}</span>
            </span>
            {onClearAuthNotice && (
              <button
                type="button"
                onClick={onClearAuthNotice}
                aria-label="Dismiss notice"
                className="rounded p-1 text-amber-700 transition-colors hover:bg-amber-100 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
