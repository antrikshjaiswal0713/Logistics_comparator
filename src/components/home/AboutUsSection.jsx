import React from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  Clock,
  HelpCircle,
  IndianRupee,
  Info,
  Layers,
  Scale,
  ShoppingBag,
  Building2,
  Store,
  User,
} from 'lucide-react';

const SHIPPING_PROBLEMS = [
  {
    number: '01',
    title: 'Confusing Shipping Prices',
    description:
      'Different courier companies may calculate shipping charges differently.',
    icon: IndianRupee,
  },
  {
    number: '02',
    title: 'Difficult Courier Selection',
    description:
      'Users often struggle to decide which courier is suitable for their shipment.',
    icon: HelpCircle,
  },
  {
    number: '03',
    title: 'Hidden or Additional Charges',
    description:
      'COD charges, fuel surcharges, GST and other applicable fees can affect the final shipping cost.',
    icon: CircleAlert,
  },
  {
    number: '04',
    title: 'Weight Calculation Confusion',
    description:
      'Actual weight and volumetric weight can affect the chargeable weight.',
    icon: Scale,
  },
  {
    number: '05',
    title: 'Delivery Speed Differences',
    description:
      'The cheapest delivery option may not always be the fastest.',
    icon: Clock,
  },
];

const HOW_RATEPULSE_HELPS = [
  'Compare shipping options in one place.',
  'Calculate actual, volumetric and chargeable weight.',
  'Evaluate prepaid and COD shipping options.',
  'Review estimated delivery timelines when available.',
  'Understand shipping price breakdowns.',
  'Make informed decisions based on cost and delivery preferences.',
];

const TARGET_AUDIENCES = [
  {
    title: 'E-commerce Sellers',
    description:
      'Evaluate prepaid vs. COD handling fees, chargeable weight rules, and transit trade-offs before dispatching marketplace or D2C orders.',
    icon: ShoppingBag,
  },
  {
    title: 'Small and Medium Businesses',
    description:
      'Standardize parcel weight calculations and compare cost vs. delivery speed options across routine B2B and B2C shipments.',
    icon: Building2,
  },
  {
    title: 'Online Store Owners',
    description:
      'Understand how box dimensions, volumetric weight, and extra surcharges influence your per-order shipping expenses.',
    icon: Store,
  },
  {
    title: 'Individuals and Occasional Shippers',
    description:
      'Check actual and volumetric weight clearly and review available shipping options before sending personal or one-off parcels.',
    icon: User,
  },
];

const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Enter pickup and delivery PIN codes.',
    detail: 'Specify your origin and destination Indian PIN codes to frame your route.',
  },
  {
    step: '02',
    title: 'Enter parcel weight and dimensions.',
    detail: 'Provide actual weight plus length, width, and height for chargeable weight calculation.',
  },
  {
    step: '03',
    title: 'Review available courier comparison information.',
    detail: 'Evaluate cost breakdowns, payment modes, and estimated delivery windows.',
  },
  {
    step: '04',
    title: 'Choose the option that suits your needs.',
    detail: 'Balance budget, transit speed, and Prepaid or COD preferences with clarity.',
  },
];

export default function AboutUsSection({ onCompareClick }) {
  return (
    <section
      id="about-us"
      className="scroll-mt-20 bg-white py-16 text-[#0B0B0B] sm:py-24"
    >
      <div className="mx-auto max-w-7xl space-y-16 px-4 sm:space-y-20 sm:px-6 lg:px-8">
        {/* A. ABOUT RATEPULSE */}
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF572F]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FF572F]">
              About Us
            </span>
            <h2 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-[#0B0B0B] sm:text-4xl">
              Making Smarter Shipping Decisions Easier
            </h2>

            <div className="mt-5 space-y-4 text-sm leading-relaxed text-neutral-600 sm:text-base">
              <p>
                RatePulse is an independent courier comparison platform designed to help
                Indian e-commerce sellers, small businesses and individuals make better
                shipping decisions.
              </p>
              <p>
                Choosing a courier service can be confusing. Different delivery companies
                may have different shipping prices, delivery timelines, weight rules, COD
                charges and service availability.
              </p>
              <p>
                RatePulse aims to simplify this process by bringing shipping information
                together in one place, helping users evaluate their available options
                before choosing a delivery service.
              </p>
              <p className="font-semibold text-[#0B0B0B]">
                Our goal is simple: make shipping comparisons easier, clearer and more
                transparent.
              </p>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-3xl border border-neutral-200 bg-[#0B0B0B] shadow-xl shadow-black/10">
              <div className="relative aspect-[4/3] w-full overflow-hidden">
                <img
                  src="/images/service-warehouse.jpg"
                  alt="Organized logistics warehouse preparing parcels for dispatch"
                  loading="lazy"
                  className="h-full w-full object-cover object-center opacity-85"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B] via-[#0B0B0B]/35 to-transparent"
                  aria-hidden="true"
                />
              </div>
              <div className="p-6 text-white">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FF572F]">
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  Independent Platform
                </div>
                <p className="mt-3 text-sm leading-relaxed text-neutral-300">
                  Built to clarify weight slabs, surcharges, and Prepaid vs. COD shipping
                  trade-offs without locking you into a single carrier.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* B. THE PROBLEM WE SOLVE */}
        <div>
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B0B0B] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
              Why It Matters
            </span>
            <h3 className="font-display mt-3 text-2xl font-extrabold tracking-tight text-[#0B0B0B] sm:text-3xl">
              The Problem We Solve
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600 sm:text-base">
              Everyday shipping decisions involve overlapping rules and charges that are
              hard to compare side by side.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {SHIPPING_PROBLEMS.map((problem) => {
              const Icon = problem.icon;
              return (
                <article
                  key={problem.number}
                  className="flex flex-col justify-between rounded-3xl border border-neutral-200 bg-[#F3F3F3]/70 p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#FF572F]/45 hover:bg-white hover:shadow-lg hover:shadow-black/5"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0B0B0B] text-[#FF572F]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="font-display text-xs font-extrabold tracking-widest text-neutral-400">
                        {problem.number}
                      </span>
                    </div>
                    <h4 className="font-display mt-4 text-lg font-extrabold text-[#0B0B0B]">
                      {problem.title}
                    </h4>
                    <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                      {problem.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* C. HOW RATEPULSE HELPS & D. OUR MISSION */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-3xl bg-[#0B0B0B] p-7 text-white shadow-xl sm:p-9 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FF572F]">
              Platform Benefits
            </span>
            <h3 className="font-display mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              How RatePulse Helps
            </h3>
            <ul className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {HOW_RATEPULSE_HELPS.map((benefit) => (
                <li
                  key={benefit}
                  className="flex items-start gap-2.5 rounded-2xl border border-white/10 bg-white/5 p-3.5 text-sm leading-relaxed text-neutral-200"
                >
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#FF572F]"
                    aria-hidden="true"
                  />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col justify-between rounded-3xl border border-[#FF572F]/25 bg-gradient-to-br from-[#FF572F]/10 via-[#F3F3F3] to-white p-7 sm:p-9 lg:col-span-5">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF572F] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                Purpose
              </span>
              <h3 className="font-display mt-3 text-2xl font-extrabold tracking-tight text-[#0B0B0B] sm:text-3xl">
                Our Mission
              </h3>
              <div className="mt-4 space-y-4 text-sm leading-relaxed text-neutral-700 sm:text-base">
                <p>
                  Our mission is to make courier comparison simple, transparent and
                  accessible for every Indian business, from small online sellers to
                  growing e-commerce companies.
                </p>
                <p className="font-medium text-[#0B0B0B]">
                  We want users to spend less time searching for shipping options and more
                  time growing their businesses.
                </p>
              </div>
            </div>

            <div className="mt-6 border-t border-neutral-200/80 pt-5">
              <button
                type="button"
                onClick={onCompareClick}
                className="inline-flex items-center gap-2 rounded-full bg-[#0B0B0B] px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-[#FF572F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF572F] cursor-pointer"
              >
                Try the Rate Calculator
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* E. WHO CAN USE RATEPULSE? */}
        <div>
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF572F]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FF572F]">
              Built For Everyone Who Ships
            </span>
            <h3 className="font-display mt-3 text-2xl font-extrabold tracking-tight text-[#0B0B0B] sm:text-3xl">
              Who Can Use RatePulse?
            </h3>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {TARGET_AUDIENCES.map((audience) => {
              const Icon = audience.icon;
              return (
                <article
                  key={audience.title}
                  className="flex flex-col rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#FF572F]/50 hover:shadow-md"
                >
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FF572F]/12 text-[#FF572F]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h4 className="font-display mt-4 text-lg font-extrabold text-[#0B0B0B]">
                    {audience.title}
                  </h4>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                    {audience.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>

        {/* F. HOW RATEPULSE WORKS */}
        <div
          id="how-it-works"
          className="scroll-mt-24 rounded-3xl bg-[#0B0B0B] p-6 text-white shadow-2xl sm:p-10"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FF572F]">
                4-Step Workflow
              </span>
              <h3 className="font-display mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                How RatePulse Works
              </h3>
            </div>
            <button
              type="button"
              onClick={onCompareClick}
              className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-[#FF572F] px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-[#E54822] focus:outline-none focus-visible:ring-2 focus-visible:ring-white sm:self-auto cursor-pointer"
            >
              Calculate Shipping Weight
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PROCESS_STEPS.map((item) => (
              <div
                key={item.step}
                className="flex flex-col rounded-2xl border border-white/10 bg-[#141414] p-5"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF572F]/15 font-display text-sm font-extrabold text-[#FF572F]">
                  {item.step}
                </span>
                <h4 className="font-display mt-4 text-base font-bold text-white">
                  {item.title}
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-neutral-400">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>

          <div
            role="note"
            className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-100 sm:text-sm"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            <p>
              <strong>Important Transparency Note:</strong> Live courier quotations,
              PIN code serviceability, and guaranteed transit schedules depend on
              authorized courier integrations and actual serviceability data. Where live
              carrier APIs are not connected, comparison previews display clearly labelled
              demonstration data only.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
