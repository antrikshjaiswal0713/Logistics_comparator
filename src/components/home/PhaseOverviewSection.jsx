import React from 'react';
import { ArrowUpRight, Compass, Truck, Shield } from 'lucide-react';

/**
 * Customer-facing overview cards anchoring the top navigation sections
 * ("How It Works", "Courier Partners", "About Us").
 */
export default function PhaseOverviewSection({ onCompareClick }) {
  return (
    <section className="bg-white py-16 text-[#0B0B0B] sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF572F]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FF572F]">
            Built for Indian Shippers
          </span>
          <h2 className="font-display mt-3 text-2xl font-extrabold tracking-tight text-[#0B0B0B] sm:text-3xl">
            Clear Weight Rules. Honest Rate Comparisons.
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-neutral-600 sm:text-base">
            RatePulse helps e-commerce sellers, small businesses, and individuals evaluate
            shipping options with transparent chargeable-weight calculations before choosing
            a delivery partner.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div
            id="how-it-works"
            className="scroll-mt-24 rounded-3xl border border-neutral-200 bg-[#F3F3F3]/60 p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-neutral-300 hover:bg-[#F3F3F3]"
          >
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0B0B0B] text-[#FF572F]">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="font-display mt-4 text-lg font-extrabold text-[#0B0B0B]">
              How RatePulse Works
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600">
              Enter your pickup and delivery PIN codes, actual parcel weight, and box
              dimensions. RatePulse calculates volumetric and chargeable weight instantly
              so you can compare shipping options on equal terms.
            </p>
          </div>

          <div
            id="courier-partners"
            className="scroll-mt-24 rounded-3xl border border-neutral-200 bg-[#F3F3F3]/60 p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-neutral-300 hover:bg-[#F3F3F3]"
          >
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0B0B0B] text-[#FF572F]">
              <Truck className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="font-display mt-4 text-lg font-extrabold text-[#0B0B0B]">
              Courier Network &amp; Sample Data
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600">
              RatePulse is an independent comparison platform, not a courier carrier. Live
              courier partner APIs are not connected yet, and any sample rate previews are
              clearly marked as illustrative estimates rather than final carrier quotes.
            </p>
          </div>

          <div
            id="about-us"
            className="scroll-mt-24 rounded-3xl border border-neutral-200 bg-[#F3F3F3]/60 p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-neutral-300 hover:bg-[#F3F3F3]"
          >
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0B0B0B] text-[#FF572F]">
              <Shield className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="font-display mt-4 text-lg font-extrabold text-[#0B0B0B]">
              Independent &amp; Transparent
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600">
              Built for Indian e-commerce sellers and small businesses to evaluate shipping
              costs, transit speeds, and Prepaid vs. Cash on Delivery (COD) trade-offs
              objectively.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-3xl bg-[#0B0B0B] p-6 text-white sm:flex-row sm:items-center sm:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#FF572F]">
              Ready to Check Your Parcel?
            </p>
            <p className="mt-1 text-sm text-neutral-300">
              Calculate your parcel&apos;s chargeable weight and validate your shipping
              route in seconds.
            </p>
          </div>
          <button
            type="button"
            onClick={onCompareClick}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#FF572F] px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-[#E54822] focus:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
          >
            Calculate Shipping Weight
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
