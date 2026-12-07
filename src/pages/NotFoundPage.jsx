import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#0B0B0B] text-white">
      <Navbar />

      <main className="flex flex-1 items-center justify-center px-4 pt-28 pb-20">
        <div className="max-w-md text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FF572F]/15 text-[#FF572F]">
            <Compass className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="mt-5 text-xs font-bold uppercase tracking-widest text-[#FF572F]">
            Error 404
          </p>
          <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Page Not Found
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-neutral-400">
            The route you requested does not exist on RatePulse. Return to the homepage
            or open the rate calculator to compare shipping options.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#FF572F] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#E54822]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Return Home
            </Link>
            <Link
              to="/compare"
              className="inline-flex items-center justify-center rounded-full border border-white/20 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-white/10"
            >
              Compare Rates
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
