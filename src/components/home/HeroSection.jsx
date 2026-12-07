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
      className="relative flex min-h-screen items-center overflow-hidden bg-[#0B0B0B] pt-28 pb-16 sm:pt-32 sm:pb-20 lg:py-28"
    >
      {/* Background Photography with Balanced Contrast Scrim */}
      <div className="absolute inset-0 z-0">
        <img
          src="/images/hero-logistics.jpg"
          alt="Illuminated freight and container logistics terminal at night"
          className="h-full w-full object-cover object-center opacity-75 brightness-110 contrast-105"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#0B0B0B]/92 via-[#0B0B0B]/68 to-[#0B0B0B]/42"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B] via-[#0B0B0B]/15 to-[#0B0B0B]/55"
          aria-hidden="true"
        />
      </div>

      {/* Foreground Two-Column Hero Content */}
      <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
        {/* Left Column: Brand Messaging & Primary CTAs */}
        <div className="lg:col-span-6 animate-fade-in-up">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/45 px-3.5 py-1.5 backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-[#FF572F]" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-widest text-neutral-100">
              Independent Courier Comparison • India
            </span>
          </div>

          <h1 className="font-display mt-6 text-4xl font-extrabold leading-[1.06] tracking-tight text-white drop-shadow-sm sm:text-5xl lg:text-6xl">
            SHIP SMARTER.
            <span className="block text-[#FF572F]">SAVE MORE.</span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-neutral-200 sm:text-lg">
            Compare courier rates, delivery speeds and shipping options — all in one
            place. Find the right delivery partner for every shipment.
          </p>

          {/* Two Primary Hero Buttons */}
          <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onCompareClick}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#FF572F] px-7 py-3.5 text-sm font-bold tracking-wide text-white shadow-xl shadow-[#FF572F]/35 transition-all hover:-translate-y-0.5 hover:bg-[#E54822] focus:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
            >
              COMPARE COURIER RATES
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={scrollToOverview}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/30 bg-black/40 px-7 py-3.5 text-sm font-bold tracking-wide text-white backdrop-blur-md transition-all hover:border-white/60 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF572F] cursor-pointer"
            >
              EXPLORE HOW IT WORKS
            </button>
          </div>

          {/* Capability Highlights */}
          <div className="mt-10 grid grid-cols-1 gap-4 border-t border-white/15 pt-7 sm:grid-cols-3">
            <div className="flex items-start gap-2.5">
              <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[#FF572F]" aria-hidden="true" />
              <div>
                <p className="text-xs font-bold text-white">Prepaid &amp; COD</p>
                <p className="mt-0.5 text-xs text-neutral-300">
                  Compare payment modes side by side
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <SlidersHorizontal
                className="mt-0.5 h-4 w-4 shrink-0 text-[#FF572F]"
                aria-hidden="true"
              />
              <div>
                <p className="text-xs font-bold text-white">Volumetric Check</p>
                <p className="mt-0.5 text-xs text-neutral-300">
                  Instant chargeable weight clarity
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-[#FF572F]"
                aria-hidden="true"
              />
              <div>
                <p className="text-xs font-bold text-white">Unbiased View</p>
                <p className="mt-0.5 text-xs text-neutral-300">
                  Independent rate comparison engine
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Prominent Shipment Comparison Calculator */}
        <div id="compare-rates" className="scroll-mt-24 lg:col-span-6 animate-fade-in-up-delayed">
          <ShipmentCalculator
            pickupInputRef={pickupInputRef}
            initialShipment={initialShipment}
          />
        </div>
      </div>
    </section>
  );
}
