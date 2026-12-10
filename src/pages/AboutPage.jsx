import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Truck } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import AboutUsSection from '../components/home/AboutUsSection';

export default function AboutPage() {
  const navigate = useNavigate();

  const handleOpenCalculator = () => {
    navigate('/compare');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#101C2C] text-white">
      <Navbar onFocusCalculator={handleOpenCalculator} />

      <main className="flex-1">
        {/* Page Header Banner */}
        <section className="border-b border-white/10 bg-[#101C2C] pt-28 pb-14 sm:pt-32 sm:pb-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#20C997] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Home
            </Link>

            <div className="mt-5 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-3xl">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-[#FF8A24]">
                  About Shipora
                </span>
                <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
                  INDEPENDENT COURIER COMPARISON FOR INDIA
                </h1>
                <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
                  Learn why we built Shipora, how chargeable weight and shipping modes
                  work, and how we help sellers, businesses, and individuals make clearer
                  shipping decisions.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/compare"
                  className="shipora-btn-primary inline-flex items-center gap-2 rounded-full bg-[#2563EB] px-6 py-3 text-xs font-bold uppercase tracking-wide text-white shadow-lg shadow-[#2563EB]/25 hover:bg-[#1D4ED8] focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#101C2C]"
                >
                  Open Rate Calculator
                  <ArrowUpRight className="shipora-btn-arrow h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/#courier-companies"
                  className="shipora-btn-secondary inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white hover:border-[#2563EB] hover:text-[#20C997] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101C2C]"
                >
                  <Truck className="shipora-btn-icon h-4 w-4" aria-hidden="true" />
                  Courier Companies
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Detailed About Us Content */}
        <AboutUsSection isStandalonePage onCompareClick={handleOpenCalculator} />
      </main>

      <Footer />
    </div>
  );
}
