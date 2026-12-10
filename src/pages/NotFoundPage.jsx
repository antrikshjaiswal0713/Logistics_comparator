import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#101C2C] text-white">
      <Navbar />

      <main className="flex flex-1 items-center justify-center px-4 pt-28 pb-20">
        <div className="max-w-md text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#2563EB]/20 text-[#20C997]">
            <Compass className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="mt-5 text-xs font-bold uppercase tracking-widest text-[#FF8A24]">
            Error 404
          </p>
          <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Page Not Found
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            The route you requested does not exist on Shipora. Return to the homepage or
            open the rate calculator to compare shipping options.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/"
              className="shipora-btn-primary inline-flex items-center justify-center gap-2 rounded-full bg-[#2563EB] px-6 py-3 text-sm font-bold text-white hover:bg-[#1D4ED8] focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#101C2C]"
            >
              <ArrowLeft className="shipora-btn-arrow-left h-4 w-4" aria-hidden="true" />
              Return Home
            </Link>
            <Link
              to="/compare"
              className="shipora-btn-secondary inline-flex items-center justify-center rounded-full border border-white/20 px-6 py-3 text-sm font-bold text-white hover:border-[#2563EB]/70 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101C2C]"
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
