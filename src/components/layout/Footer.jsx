import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Globe, Mail, Share2 } from 'lucide-react';
import BrandLogo from './BrandLogo';

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const location = useLocation();
  const navigate = useNavigate();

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
    if (location.pathname === '/') {
      const target = document.getElementById(sectionId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else {
      navigate(`/#${sectionId}`);
    }
  };

  const linkClass =
    'text-sm text-neutral-400 transition-colors duration-200 hover:text-[#FF572F] focus:outline-none focus-visible:text-[#FF572F]';

  return (
    <footer className="border-t border-white/10 bg-[#0B0B0B] text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Column 1 - Brand */}
          <div className="lg:col-span-5">
            <Link
              to="/"
              onClick={handleHomeTop}
              className="inline-block rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF572F]"
              aria-label="RatePulse Home"
            >
              <BrandLogo />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-neutral-400">
              Compare courier prices, delivery speeds and shipping options in one place.
              Make smarter shipping decisions with RatePulse.
            </p>
            <div className="mt-6 flex items-center gap-3">
              <Link
                to="/contact"
                aria-label="Contact RatePulse via email"
                title="Contact RatePulse"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-neutral-300 transition-all hover:border-[#FF572F] hover:bg-[#FF572F]/15 hover:text-[#FF572F]"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/compare"
                aria-label="Open RatePulse Rate Comparator"
                title="Compare Courier Rates"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-neutral-300 transition-all hover:border-[#FF572F] hover:bg-[#FF572F]/15 hover:text-[#FF572F]"
              >
                <Globe className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/contact"
                aria-label="Social channels coming soon — reach us via Contact Us"
                title="Social channels coming soon"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-neutral-300 transition-all hover:border-[#FF572F] hover:bg-[#FF572F]/15 hover:text-[#FF572F]"
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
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
                  href="/#courier-partners"
                  onClick={(e) => handleSectionLink(e, 'courier-partners')}
                  className={linkClass}
                >
                  Courier Partners
                </a>
              </li>
              <li>
                <a
                  href="/#about-us"
                  onClick={(e) => handleSectionLink(e, 'about-us')}
                  className={linkClass}
                >
                  About Us
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3 - Account */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-xs font-bold uppercase tracking-widest text-white">
              Account
            </h3>
            <ul className="mt-4 space-y-3">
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

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 text-xs text-neutral-500 sm:flex-row sm:items-center">
          <p>&copy; {currentYear} RatePulse. All rights reserved.</p>
          <p>
            Independent courier comparison platform. Sample estimates are illustrative and
            not live carrier quotations.
          </p>
        </div>
      </div>
    </footer>
  );
}
