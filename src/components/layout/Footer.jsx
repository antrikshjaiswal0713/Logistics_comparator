import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Globe, Mail, Share2 } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useAuth } from '../../context/AuthContext';

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, signOut } = useAuth();

  const handleHomeTop = (e) => {
    e.preventDefault();
    if (location.pathname === '/') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate('/');
    }
  };

  const handleSectionLink = (e, sectionId) => {
    e.preventDefault();
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      navigate(`/#${sectionId}`);
    }
  };

  const linkClass =
    'relative inline-block py-0.5 text-sm text-slate-300 transition-colors duration-200 hover:text-white focus:outline-none focus-visible:text-[#2563EB] focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-sm after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-[#2563EB] after:opacity-0 after:transition-all after:duration-250 hover:after:scale-x-100 hover:after:opacity-100 motion-reduce:after:transition-none';

  return (
    <footer className="border-t border-white/10 bg-[#101C2C] text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Column 1 - Brand */}
          <div className="lg:col-span-5">
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/"
                onClick={handleHomeTop}
                className="inline-block rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                aria-label="Shipora Home"
              >
                <BrandLogo size="footer" />
              </Link>
              <div className="min-w-0">
                <p className="font-display text-lg font-extrabold tracking-tight text-white">
                  Shipora
                </p>
                <p className="text-xs font-semibold tracking-wide text-[#20C997]">
                  Ship Smarter. Deliver Better.
                </p>
              </div>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300">
              An independent courier comparison platform helping Indian sellers,
              businesses, and individuals evaluate shipping costs, weights, and delivery
              options in one place.
            </p>
            <div className="mt-6 flex items-center gap-3">
              <Link
                to="/contact"
                aria-label="Contact Shipora via email"
                title="Contact Shipora"
                className="shipora-btn-secondary inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300 hover:border-[#2563EB] hover:bg-[#2563EB]/20 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              >
                <Mail className="shipora-btn-icon h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/compare"
                aria-label="Open Shipora Rate Comparator"
                title="Compare Courier Rates"
                className="shipora-btn-secondary inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300 hover:border-[#2563EB] hover:bg-[#2563EB]/20 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              >
                <Globe className="shipora-btn-icon h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/contact"
                aria-label="Social channels coming soon — reach us via Contact Us"
                title="Social channels coming soon"
                className="shipora-btn-secondary inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300 hover:border-[#2563EB] hover:bg-[#2563EB]/20 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              >
                <Share2 className="shipora-btn-icon h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Column 2 - Quick Links */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-xs font-bold uppercase tracking-widest text-white">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-3">
              <li>
                <a href="/" onClick={handleHomeTop} className={linkClass}>
                  Home
                </a>
              </li>
              <li>
                <Link to="/compare" className={linkClass}>
                  Compare Rates
                </Link>
              </li>
              <li>
                <a
                  href="/#how-it-works"
                  onClick={(e) => handleSectionLink(e, 'how-it-works')}
                  className={linkClass}
                >
                  How It Works
                </a>
              </li>
              <li>
                <a
                  href="/#courier-companies"
                  onClick={(e) => handleSectionLink(e, 'courier-companies')}
                  className={linkClass}
                >
                  Courier Companies
                </a>
              </li>
              <li>
                <Link to="/about" className={linkClass}>
                  About Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3 - Account */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-xs font-bold uppercase tracking-widest text-white">
              Account
            </h3>
            <ul className="mt-4 space-y-3">
              {isAuthenticated ? (
                <>
                  {user?.email && (
                    <li className="truncate text-xs text-slate-400" title={user.email}>
                      {user.email}
                    </li>
                  )}
                  <li>
                    <Link to="/dashboard" className={linkClass}>
                      Dashboard
                    </Link>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => signOut()}
                      className={`${linkClass} cursor-pointer`}
                    >
                      Logout
                    </button>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link to="/login" className={linkClass}>
                      Login
                    </Link>
                  </li>
                  <li>
                    <Link to="/register" className={linkClass}>
                      Create Account
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          {/* Column 4 - Legal */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-xs font-bold uppercase tracking-widest text-white">
              Legal
            </h3>
            <ul className="mt-4 space-y-3">
              <li>
                <Link to="/privacy" className={linkClass}>
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className={linkClass}>
                  Terms and Conditions
                </Link>
              </li>
              <li>
                <Link to="/contact" className={linkClass}>
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>&copy; {currentYear} Shipora. All rights reserved.</p>
          <p>
            Independent courier comparison platform. Sample estimates are illustrative and
            not live carrier quotations.
          </p>
        </div>
      </div>
    </footer>
  );
}
