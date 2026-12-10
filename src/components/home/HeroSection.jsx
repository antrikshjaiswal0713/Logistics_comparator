import React from 'react';
import { ArrowRight, ShieldCheck, Layers, SlidersHorizontal } from 'lucide-react';
import ShipmentCalculator from '../calculator/ShipmentCalculator';

export default function HeroSection({
  pickupInputRef,
  onCompareClick,
  initialShipment,
}) {
  const scrollToOverview = () => {
    const el = document.querySelector('#how-it-works');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="hero"
      className="relative flex min-h-screen items-center overflow-hidden bg-[#101C2C] pt-28 pb-16 sm:pt-32 sm:pb-20 lg:py-28"
    >
      {/* Background Photography with Subtle Tech Grid & Midnight Navy Scrim */}
      <div className="absolute inset-0 z-0">
        <img
          src="/images/hero-logistics.jpg"
          alt="Illuminated freight and container logistics terminal at night"
          className="h-full w-full object-cover object-center opacity-55 brightness-105 contrast-105"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#101C2C]/96 via-[#101C2C]/82 to-[#101C2C]/60"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#101C2C] via-[#101C2C]/25 to-[#101C2C]/70"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -left-24 top-20 h-80 w-80 rounded-full bg-[#2563EB]/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute right-1/4 bottom-12 h-72 w-72 rounded-full bg-[#20C997]/12 blur-3xl"
          aria-hidden="true"
        />
      </div>

      {/* Foreground Two-Column Hero Content */}
      <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
        {/* Left Column: Brand Messaging & Primary CTAs */}
        <div className="w-full min-w-0 lg:col-span-6 animate-fade-in-up">
          <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-white/15 bg-[#17263B]/85 px-3 py-1.5 backdrop-blur-md sm:px-3.5">
            <span className="h-2 w-2 shrink-0 rounded-full bg-[#FF8A24]" aria-hidden="true" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-100 sm:text-xs sm:tracking-widest">
              Shipora • Modern Logistics Comparison
            </span>
          </div>

          <h1 className="font-display mt-6 text-4xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-6xl">
            SHIP SMARTER.
            <span className="block text-[#20C997]">DELIVER BETTER.</span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg">
            Compare courier options, understand shipping costs and find smarter delivery
            solutions for your business.
          </p>

          {/* Two Primary Hero Buttons */}
          <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onCompareClick}
              className="shipora-btn-primary inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#2563EB] px-7 py-3.5 text-sm font-bold tracking-wide text-white shadow-xl shadow-[#2563EB]/30 hover:bg-[#1D4ED8] focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#101C2C] cursor-pointer"
            >
              Compare Shipping Rates
              <ArrowRight className="shipora-btn-arrow h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={scrollToOverview}
              className="shipora-btn-secondary inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-white/25 bg-[#17263B]/75 px-7 py-3.5 text-sm font-bold tracking-wide text-white backdrop-blur-md hover:border-[#20C997]/70 hover:bg-[#17263B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101C2C] cursor-pointer"
            >
              Learn How It Works
            </button>
          </div>

          {/* Capability Highlights */}
          <div className="mt-10 grid grid-cols-1 gap-3.5 border-t border-white/15 pt-7 sm:grid-cols-3">
            <div className="flex items-start gap-2.5 rounded-2xl border border-white/10 bg-[#17263B]/70 p-3.5 backdrop-blur-sm">
              <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[#20C997]" aria-hidden="true" />
              <div>
                <p className="text-xs font-bold text-white">Prepaid &amp; COD</p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                  Compare payment modes side by side
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-2xl border border-white/10 bg-[#17263B]/70 p-3.5 backdrop-blur-sm">
              <SlidersHorizontal
                className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]"
                aria-hidden="true"
              />
              <div>
                <p className="text-xs font-bold text-white">Volumetric Check</p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                  Instant chargeable weight clarity
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-2xl border border-white/10 bg-[#17263B]/70 p-3.5 backdrop-blur-sm">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-[#FF8A24]"
                aria-hidden="true"
              />
              <div>
                <p className="text-xs font-bold text-white">Unbiased View</p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                  Independent rate comparison engine
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Prominent Shipment Comparison Calculator */}
        <div id="compare-rates" className="w-full min-w-0 scroll-mt-24 lg:col-span-6 animate-fade-in-up-delayed">
          <ShipmentCalculator
            pickupInputRef={pickupInputRef}
            initialShipment={initialShipment}
          />
        </div>
      </div>
    </section>
  );
}
