import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Calculator,
  Loader2,
  Package,
  Scale,
  Truck,
} from 'lucide-react';
import {
  formatCalculationDate,
  formatIllustrativePrice,
  formatPaymentModeLabel,
} from './shipmentHistoryUiHelpers';

/**
 * Three-column main workspace panels matching the reference card grid:
 * 1. Recent Shipments (displays up to 4 recent saved calculations with Reopen & View All)
 * 2. Courier Comparison (prominent Compare Rates CTA to /compare)
 * 3. Shipping Activity (empty chart frame with no invented data)
 */
export default function DashboardPanels({
  calculations = [],
  shipments = [],
  isLoadingHistory = false,
  historyError = '',
  onViewAll,
  onReopenCalculation,
}) {
  const recentCalculations =
    Array.isArray(calculations) && calculations.length > 0
      ? calculations.slice(0, 4)
      : Array.isArray(shipments)
        ? shipments.slice(0, 4)
        : [];
  const hasRecent = recentCalculations.length > 0;

  return (
    <section aria-label="Dashboard workspace panels" className="mt-4 sm:mt-6">
      <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
        {/* Panel 1: Recent Shipments / Saved Calculations */}
        <article className="flex h-full min-w-0 flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:rounded-3xl sm:p-6 lg:p-7">
          <div className="flex flex-1 flex-col">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-lg font-bold text-[#101C2C] sm:text-xl">
                  Recent Shipments
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 sm:mt-1 sm:text-sm">
                  Latest saved rate calculations
                </p>
              </div>
              {hasRecent && onViewAll ? (
                <button
                  type="button"
                  onClick={onViewAll}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-[#F1F5F9] px-3 py-1 text-xs font-semibold text-[#101C2C] transition-colors hover:border-[#2563EB] hover:text-[#2563EB] cursor-pointer"
                >
                  View All
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : (
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F1F5F9] text-slate-600 sm:h-10 sm:w-10">
                  <Package className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                </span>
              )}
            </div>

            {isLoadingHistory ? (
              <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-2xl border border-slate-200/70 bg-[#F1F5F9]/60 px-4 py-8 text-center sm:mt-6">
                <Loader2 className="h-6 w-6 animate-spin text-[#2563EB]" aria-hidden="true" />
                <p className="mt-2.5 text-xs font-semibold text-slate-600 sm:text-sm">
                  Loading calculation history...
                </p>
              </div>
            ) : historyError ? (
              <div
                role="alert"
                className="mt-4 flex flex-1 flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50/70 px-4 py-6 text-center sm:mt-6"
              >
                <AlertCircle className="h-5 w-5 text-red-600" aria-hidden="true" />
                <p className="mt-2 text-xs font-medium text-red-800 sm:text-sm">
                  {historyError}
                </p>
              </div>
            ) : hasRecent ? (
              <ul className="mt-4 space-y-2.5 sm:mt-5">
                {recentCalculations.map((item) => {
                  const pickup = item.pickup_pin ?? item.pickupPin;
                  const delivery = item.delivery_pin ?? item.deliveryPin;
                  const weight = item.chargeable_weight_kg ?? item.chargeableWeightKg;
                  const payment = formatPaymentModeLabel(item.payment_mode ?? item.paymentMode);
                  const dateLabel = formatCalculationDate(item.created_at ?? item.createdAt);
                  const priceLabel = formatIllustrativePrice(item.cheapest_price);

                  return (
                    <li
                      key={item.id || `${pickup}-${delivery}-${dateLabel}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-[#F1F5F9]/70 p-3 transition-colors hover:border-[#2563EB]/35 sm:rounded-2xl sm:p-3.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#101C2C]">
                          {pickup} &rarr; {delivery}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-600">
                          {weight} kg &bull; {payment} &bull; {dateLabel}
                        </p>
                        {priceLabel && (
                          <p className="mt-0.5 text-[11px] font-semibold text-[#129972]">
                            From {priceLabel} (Demo)
                          </p>
                        )}
                      </div>

                      {onReopenCalculation && (
                        <button
                          type="button"
                          onClick={() => onReopenCalculation(item)}
                          aria-label={`Reopen calculation ${pickup} to ${delivery}`}
                          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#101C2C] transition-colors hover:border-[#2563EB] hover:text-[#2563EB] cursor-pointer"
                        >
                          Reopen
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-[#F1F5F9]/70 px-4 py-5 text-center sm:mt-6 sm:px-6 sm:py-9">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#20C997] shadow-sm sm:h-12 sm:w-12 sm:rounded-2xl">
                  <Package className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="font-display mt-3 text-sm font-bold text-[#101C2C] sm:mt-4 sm:text-base">
                  No saved calculations yet
                </h3>
                <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500 sm:mt-1.5 sm:text-sm">
                  Run a rate comparison while signed in to save and revisit your calculations
                  here.
                </p>
              </div>
            )}
          </div>

          <div className="mt-4 border-t border-slate-100 pt-3.5 sm:mt-6 sm:pt-5">
            {hasRecent && onViewAll ? (
              <button
                type="button"
                onClick={onViewAll}
                className="shipora-btn-secondary inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#101C2C] hover:border-[#2563EB] hover:text-[#2563EB] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] sm:rounded-2xl sm:px-5 sm:py-3 cursor-pointer"
              >
                View All Calculations ({calculations.length})
                <ArrowRight className="shipora-btn-arrow h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <Link
                to="/compare"
                className="shipora-btn-secondary inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#101C2C] hover:border-[#2563EB] hover:text-[#2563EB] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] sm:rounded-2xl sm:px-5 sm:py-3"
              >
                <Calculator className="shipora-btn-icon h-4 w-4" aria-hidden="true" />
                Open Shipping Calculator
              </Link>
            )}
          </div>
        </article>

        {/* Panel 2: Courier Comparison */}
        <article className="flex h-full min-w-0 flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:rounded-3xl sm:p-6 lg:p-7">
          <div className="flex flex-1 flex-col">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-lg font-bold text-[#101C2C] sm:text-xl">
                  Courier Comparison
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 sm:mt-1 sm:text-sm">
                  Weight, speed &amp; payment evaluation
                </p>
              </div>
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2563EB]/10 text-[#2563EB] sm:h-10 sm:w-10">
                <Truck className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
              </span>
            </div>

            <div className="mt-4 flex flex-1 flex-col justify-center rounded-2xl bg-[#101C2C] p-4 text-white sm:mt-6 sm:p-6">
              <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#20C997] sm:px-3 sm:py-1 sm:text-xs">
                <Scale className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Volumetric &amp; Chargeable Weight
              </div>
              <h3 className="font-display mt-3 text-base font-bold text-white sm:mt-4 sm:text-lg">
                Evaluate courier options side by side
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:mt-2 sm:text-sm">
                Enter pickup and delivery PIN codes, parcel dimensions, and Prepaid or COD
                preference to compare illustrative courier prices and transit windows.
              </p>
            </div>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-3.5 sm:mt-6 sm:pt-5">
            <Link
              to="/compare"
              className="shipora-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#2563EB]/20 hover:bg-[#1D4ED8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#101C2C] focus-visible:ring-offset-2 sm:rounded-2xl sm:px-5 sm:py-3"
            >
              Compare Rates
              <ArrowUpRight className="shipora-btn-arrow h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </article>

        {/* Panel 3: Shipping Activity */}
        <article className="flex h-full min-w-0 flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition-shadow hover:shadow-md md:col-span-2 lg:col-span-1 sm:rounded-3xl sm:p-6 lg:p-7">
          <div className="flex flex-1 flex-col">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-lg font-bold text-[#101C2C] sm:text-xl">
                  Shipping Activity
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 sm:mt-1 sm:text-sm">
                  Volume &amp; mode trend analytics
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-slate-200 bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 sm:px-3 sm:py-1 sm:text-xs">
                Coming Soon
              </span>
            </div>

            {/* Clean Chart Container Ready for Real Historical Series (No Fake Data) */}
            <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-[#F1F5F9]/70 px-4 py-5 text-center sm:mt-6 sm:px-6 sm:py-9">
              <div
                className="mb-3 flex w-full max-w-[170px] items-end justify-between gap-2 px-2 opacity-35 sm:mb-4 sm:max-w-[220px] sm:gap-2.5 sm:px-3"
                aria-hidden="true"
              >
                <span className="h-5 w-full rounded-t-md border border-dashed border-slate-400 bg-white/75 sm:h-7" />
                <span className="h-8 w-full rounded-t-md border border-dashed border-slate-400 bg-white/75 sm:h-11" />
                <span className="h-6 w-full rounded-t-md border border-dashed border-slate-400 bg-white/75 sm:h-8" />
                <span className="h-10 w-full rounded-t-md border border-dashed border-slate-400 bg-white/75 sm:h-14" />
                <span className="h-7 w-full rounded-t-md border border-dashed border-slate-400 bg-white/75 sm:h-9" />
              </div>
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#2563EB] shadow-sm sm:h-10 sm:w-10">
                <BarChart3 className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
              </span>
              <h3 className="font-display mt-2.5 text-sm font-bold text-[#101C2C] sm:mt-3.5 sm:text-base">
                No activity data yet
              </h3>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500 sm:mt-1.5 sm:text-sm">
                Charts and shipping trends will display once real historical shipment data
                is available.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5 text-xs text-slate-500 sm:mt-6 sm:pt-5 sm:text-sm">
            <span>Real-time analytics</span>
            <Link
              to="/compare"
              className="inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:underline"
            >
              Start comparing
              <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            </Link>
          </div>
        </article>
      </div>
    </section>
  );
}
