import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Calculator, Package, Wallet } from 'lucide-react';

/**
 * Three-column summary KPI cards modeled on the dashboard visual hierarchy:
 * circular icon badge + title + top-right action button + primary readout + footer pill.
 * Compact on mobile (< sm), spacious two-column on tablet (md), three-column on desktop (lg+).
 */
export default function OverviewSummaryCards({
  totalShipments = 0,
  rateCalculations = 0,
  onSelectShipmentsTab,
}) {
  return (
    <section aria-label="Dashboard summary metrics">
      <div className="grid grid-cols-1 gap-3.5 sm:gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
        {/* Card 1: Total Shipments */}
        <article className="flex h-full min-w-0 flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:rounded-3xl sm:p-6 lg:p-7">
          <div className="flex items-start justify-between gap-3 sm:gap-4">
            <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#20C997]/15 text-[#129972] ring-2 ring-[#20C997]/10 sm:h-12 sm:w-12 sm:ring-4">
                <Package className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-[15px] font-bold text-[#101C2C] sm:text-base">
                  Total Shipments
                </h2>
                <p className="text-xs text-slate-500 sm:mt-0.5 sm:text-sm">
                  Saved shipment log
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onSelectShipmentsTab}
              aria-label="View My Shipments"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:border-[#101C2C] hover:bg-[#101C2C] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] sm:h-10 sm:w-10 cursor-pointer"
            >
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="my-3.5 flex flex-col justify-center sm:my-6 sm:min-h-[72px]">
            <p className="font-display text-4xl font-extrabold tracking-tight text-[#101C2C] tabular-nums sm:text-5xl">
              {totalShipments}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 sm:pt-4">
            <span className="text-xs text-slate-500 sm:text-sm">Shipment history sync</span>
            <span className="rounded-full border border-slate-200 bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 sm:px-3 sm:py-1 sm:text-xs">
              Not active yet
            </span>
          </div>
        </article>

        {/* Card 2: Rate Calculations */}
        <article className="flex h-full min-w-0 flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:rounded-3xl sm:p-6 lg:p-7">
          <div className="flex items-start justify-between gap-3 sm:gap-4">
            <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2563EB]/15 text-[#2563EB] ring-2 ring-[#2563EB]/10 sm:h-12 sm:w-12 sm:ring-4">
                <Calculator className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-[15px] font-bold text-[#101C2C] sm:text-base">
                  Rate Calculations
                </h2>
                <p className="text-xs text-slate-500 sm:mt-0.5 sm:text-sm">
                  Saved quote runs
                </p>
              </div>
            </div>

            <Link
              to="/compare"
              aria-label="Open Rate Calculator"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:border-[#2563EB] hover:bg-[#2563EB] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] sm:h-10 sm:w-10"
            >
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="my-3.5 flex flex-col justify-center sm:my-6 sm:min-h-[72px]">
            <p className="font-display text-4xl font-extrabold tracking-tight text-[#101C2C] tabular-nums sm:text-5xl">
              {rateCalculations}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 sm:pt-4">
            <span className="text-xs text-slate-500 sm:text-sm">Account quote history</span>
            <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB] sm:px-3 sm:py-1 sm:text-xs">
              {rateCalculations > 0 ? 'Saved in account' : 'Run calculator'}
            </span>
          </div>
        </article>

        {/* Card 3: Potential Savings */}
        <article className="flex h-full min-w-0 flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition-shadow hover:shadow-md md:col-span-2 lg:col-span-1 sm:rounded-3xl sm:p-6 lg:p-7">
          <div className="flex items-start justify-between gap-3 sm:gap-4">
            <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FF8A24]/15 text-[#D96A0B] ring-2 ring-[#FF8A24]/10 sm:h-12 sm:w-12 sm:ring-4">
                <Wallet className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-[15px] font-bold text-[#101C2C] sm:text-base">
                  Potential Savings
                </h2>
                <p className="text-xs text-slate-500 sm:mt-0.5 sm:text-sm">
                  Courier cost spread
                </p>
              </div>
            </div>

            <Link
              to="/compare"
              aria-label="Compare shipping rates"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:border-[#FF8A24] hover:bg-[#FF8A24] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] sm:h-10 sm:w-10"
            >
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="my-3.5 flex flex-col justify-center sm:my-6 sm:min-h-[72px]">
            <p className="font-display text-2xl font-extrabold tracking-tight text-slate-500 sm:text-3xl">
              Unavailable
            </p>
            <p className="mt-1 text-xs leading-snug text-slate-500 sm:mt-1.5 sm:text-sm">
              Tracked once saved comparison history is enabled.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 sm:pt-4">
            <span className="text-xs text-slate-500 sm:text-sm">
              Real quote data required
            </span>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 sm:px-3 sm:py-1 sm:text-xs">
              Awaiting history
            </span>
          </div>
        </article>
      </div>
    </section>
  );
}
