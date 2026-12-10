import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  CircleAlert,
  Clock,
  HelpCircle,
  IndianRupee,
  Info,
  Layers,
  MapPin,
  Scale,
  ShoppingBag,
  SlidersHorizontal,
  Building2,
  Store,
  User,
} from 'lucide-react';

const SHIPPING_PROBLEMS = [
  {
    number: '01',
    title: 'Confusing Price Comparisons',
    description: 'Comparing courier prices can be confusing.',
    icon: IndianRupee,
  },
  {
    number: '02',
    title: 'Different Pricing Structures',
    description: 'Different companies have different pricing structures.',
    icon: HelpCircle,
  },
  {
    number: '03',
    title: 'Volumetric Weight Impact',
    description: 'Volumetric weight can increase shipping costs.',
    icon: Scale,
  },
  {
    number: '04',
    title: 'Unclear COD & Extra Fees',
    description: 'COD charges and additional fees can make pricing unclear.',
    icon: CircleAlert,
  },
  {
    number: '05',
    title: 'Speed vs. Cost Trade-Off',
    description: 'Choosing between faster and cheaper delivery is difficult.',
    icon: Clock,
  },
];

const HOW_SHIPORA_HELPS = [
  'Compare courier options in one place.',
  'Calculate actual, volumetric, and chargeable weight.',
  'Understand prepaid and COD shipping options.',
  'View estimated delivery times when available.',
  'Understand shipping price breakdowns.',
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
    title: 'Individuals Sending Parcels',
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
    icon: MapPin,
  },
  {
    step: '02',
    title: 'Enter parcel weight and dimensions.',
    detail: 'Provide actual weight plus length, width, and height for chargeable weight calculation.',
    icon: Scale,
  },
  {
    step: '03',
    title: 'Select shipping preference.',
    detail: 'Choose Domestic, Express, Surface, Air, or E-commerce shipping preferences.',
    icon: SlidersHorizontal,
  },
  {
    step: '04',
    title: 'Compare available courier options.',
    detail: 'Evaluate price breakdowns, Prepaid vs. COD availability, and estimated transit windows.',
    icon: BarChart3,
  },
  {
    step: '05',
    title: 'Choose the suitable option.',
    detail: 'Balance budget, delivery speed, and payment mode with full clarity.',
    icon: CheckCircle2,
  },
];

export default function AboutUsSection({ onCompareClick, isStandalonePage = false }) {
  return (
    <section
      id="about-us"
      className="scroll-mt-20 bg-white py-16 text-[#101C2C] sm:py-24"
    >
      <div className="mx-auto max-w-7xl space-y-16 px-4 sm:space-y-20 sm:px-6 lg:px-8">
        {/* A. WHO WE ARE / ABOUT SHIPORA */}
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2563EB]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
              Who We Are
            </span>
            <h2 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-[#101C2C] sm:text-4xl">
              Making Smarter Shipping Decisions Easier
            </h2>

            <div className="mt-5 space-y-4 text-sm leading-relaxed text-slate-600 sm:text-base">
              <p>
                Shipora is an independent courier comparison platform designed for Indian
                e-commerce sellers, small businesses, online store owners, and
                individuals. Our goal is to make courier comparison easier by helping
                users understand shipping costs, delivery estimates, parcel weight, and
                available shipping options.
              </p>
              <p>
                Different delivery companies often apply different rate slabs, volumetric
                rules, COD charges, and transit schedules. Shipora brings shipping
                details together in one place so you can evaluate your options clearly
                before choosing a courier service.
              </p>
            </div>

            {!isStandalonePage && (
              <div className="mt-6">
                <Link
                  to="/about"
                  className="shipora-btn-secondary inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-[#F1F5F9] px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-[#101C2C] hover:border-[#2563EB] hover:bg-[#2563EB] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2"
                >
                  View Full About Us Page
                  <ArrowUpRight className="shipora-btn-arrow h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>

          <div className="min-w-0 lg:col-span-5">
            <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-[#101C2C] shadow-xl shadow-[#101C2C]/15">
              <div className="relative aspect-[4/3] w-full overflow-hidden">
                <img
                  src="/images/service-warehouse.jpg"
                  alt="Organized logistics warehouse preparing parcels for dispatch"
                  loading="lazy"
                  className="h-full w-full object-cover object-center opacity-85"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#101C2C] via-[#101C2C]/35 to-transparent"
                  aria-hidden="true"
                />
              </div>
              <div className="p-6 text-white">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FF8A24]">
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  Independent Platform
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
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
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#101C2C] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
              Why It Matters
            </span>
            <h3 className="font-display mt-3 text-2xl font-extrabold tracking-tight text-[#101C2C] sm:text-3xl">
              The Problem We Solve
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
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
                  className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-[#F1F5F9]/80 p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2563EB]/45 hover:bg-white hover:shadow-lg hover:shadow-[#101C2C]/5"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#101C2C] text-[#20C997]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="font-display text-xs font-extrabold tracking-widest text-slate-400">
                        {problem.number}
                      </span>
                    </div>
                    <h4 className="font-display mt-4 text-lg font-extrabold text-[#101C2C]">
                      {problem.title}
                    </h4>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {problem.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* C. HOW SHIPORA HELPS & D. OUR MISSION */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="min-w-0 rounded-3xl bg-[#101C2C] p-7 text-white shadow-xl sm:p-9 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#20C997]">
              Platform Benefits
            </span>
            <h3 className="font-display mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              How Shipora Helps
            </h3>
            <ul className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {HOW_SHIPORA_HELPS.map((benefit) => (
                <li
                  key={benefit}
                  className="flex items-start gap-2.5 rounded-2xl border border-white/10 bg-[#17263B] p-3.5 text-sm leading-relaxed text-slate-200"
                >
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#20C997]"
                    aria-hidden="true"
                  />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex min-w-0 flex-col justify-between rounded-3xl border border-slate-200 bg-[#F1F5F9] p-7 sm:p-9 lg:col-span-5">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                Purpose
              </span>
              <h3 className="font-display mt-3 text-2xl font-extrabold tracking-tight text-[#101C2C] sm:text-3xl">
                Our Mission
              </h3>
              <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-700 sm:text-base">
                <p className="font-semibold text-[#101C2C]">
                  Make courier comparison simple, transparent, and accessible for everyone.
                </p>
                <p>
                  Whether you run a growing online store or ship parcels occasionally,
                  Shipora helps you spend less time decoding rate cards and more time
                  running your business.
                </p>
              </div>
            </div>

            <div className="mt-6 border-t border-slate-200 pt-5">
              <button
                type="button"
                onClick={onCompareClick}
                className="shipora-btn-primary inline-flex items-center gap-2 rounded-full bg-[#2563EB] px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#101C2C] focus-visible:ring-offset-2 hover:bg-[#1D4ED8] cursor-pointer"
              >
                Try the Rate Calculator
                <ArrowUpRight className="shipora-btn-arrow h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* E. WHO CAN USE SHIPORA? */}
        <div>
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2563EB]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
              Built For Everyone Who Ships
            </span>
            <h3 className="font-display mt-3 text-2xl font-extrabold tracking-tight text-[#101C2C] sm:text-3xl">
              Who Can Use Shipora?
            </h3>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {TARGET_AUDIENCES.map((audience) => {
              const Icon = audience.icon;
              return (
                <article
                  key={audience.title}
                  className="flex flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2563EB]/50 hover:shadow-md"
                >
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#2563EB]/10 text-[#2563EB]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h4 className="font-display mt-4 text-lg font-extrabold text-[#101C2C]">
                    {audience.title}
                  </h4>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {audience.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>

        {/* F. HOW IT WORKS */}
        <div
          id="how-it-works"
          className="scroll-mt-24 rounded-3xl bg-[#101C2C] p-6 text-white shadow-2xl sm:p-10"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FF8A24]">
                5-Step Workflow
              </span>
              <h3 className="font-display mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                How It Works
              </h3>
            </div>
            <button
              type="button"
              onClick={onCompareClick}
              className="shipora-btn-primary inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-[#2563EB] px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-white hover:bg-[#1D4ED8] focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#101C2C] sm:self-auto cursor-pointer"
            >
              Compare Shipping Rates
              <ArrowUpRight className="shipora-btn-arrow h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {PROCESS_STEPS.map((item) => {
              const StepIcon = item.icon;
              return (
                <div
                  key={item.step}
                  className="flex min-w-0 flex-col rounded-2xl border border-white/10 bg-[#17263B] p-5 transition-colors duration-200 hover:border-[#2563EB]/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#2563EB]/20 text-[#20C997]">
                      <StepIcon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="font-display text-xs font-extrabold tracking-widest text-slate-400">
                      STEP {item.step}
                    </span>
                  </div>
                  <h4 className="font-display mt-4 text-base font-bold text-white">
                    {item.title}
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    {item.detail}
                  </p>
                </div>
              );
            })}
          </div>

          <div
            role="note"
            className="mt-6 flex items-start gap-3 rounded-2xl border border-[#FF8A24]/35 bg-[#FF8A24]/10 p-4 text-xs leading-relaxed text-amber-100 sm:text-sm"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#FF8A24]" aria-hidden="true" />
            <p>
              <strong>Important Notice:</strong> Live prices and serviceability depend on
              authorized courier integrations and actual provider availability. Where live
              carrier APIs are not connected, comparison previews display clearly labelled
              demonstration data only.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
