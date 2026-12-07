import React, { useState } from 'react';
import {
  Clock,
  Scale,
  Truck,
  Plane,
  Zap,
  Package,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { PAYMENT_MODES } from '../../config/shippingRules';
import PriceBreakdown from './PriceBreakdown';

const MODE_ICONS = {
  Surface: Truck,
  Standard: Package,
  Air: Plane,
  Express: Zap,
};

const BADGE_STYLES = {
  CHEAPEST: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  FASTEST: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
  'BEST VALUE': 'bg-[#FF572F]/20 text-[#FF572F] border-[#FF572F]/40',
};

export default function ComparisonCard({ courier }) {
  const [showDetails, setShowDetails] = useState(false);

  const ModeIcon = MODE_ICONS[courier.shippingMode] || Package;
  const isCodMode = courier.effectivePaymentMode === PAYMENT_MODES.COD;
  const additionalCharges =
    courier.breakdown.fuelSurcharge +
    courier.breakdown.codCharge +
    courier.breakdown.otherSurcharges +
    courier.breakdown.gstAmount;

  return (
    <article
      className={`rounded-3xl border p-5 transition-all duration-200 sm:p-6 ${
        courier.availableForMode
          ? 'border-white/12 bg-[#141414] hover:border-[#FF572F]/45'
          : 'border-white/5 bg-[#101010] opacity-75'
      }`}
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        {/* Left: Courier Identity, Dynamic Labels & Mode */}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-lg font-extrabold text-white sm:text-xl">
              {courier.name}
            </h3>
            <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-neutral-300">
              Demonstration
            </span>
            {courier.badges.map((badge) => (
              <span
                key={badge}
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                  BADGE_STYLES[badge] || 'bg-white/10 text-white border-white/20'
                }`}
              >
                {badge}
              </span>
            ))}
          </div>

          <p className="mt-1 text-xs text-neutral-400">
            {courier.serviceLabel} &bull; {courier.notes}
          </p>

          {/* Key Attributes */}
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-neutral-300">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#FF572F]" aria-hidden="true" />
              Est. {courier.minDays}
              {courier.maxDays > courier.minDays ? `–${courier.maxDays}` : ''} business{' '}
              {courier.maxDays === 1 ? 'day' : 'days'} (illustrative)
            </span>

            <span className="inline-flex items-center gap-1.5">
              <ModeIcon className="h-3.5 w-3.5 text-[#FF572F]" aria-hidden="true" />
              {courier.shippingMode} Mode
            </span>

            <span className="inline-flex items-center gap-1.5">
              <Scale className="h-3.5 w-3.5 text-neutral-400" aria-hidden="true" />
              {courier.chargeableWeightKg.toFixed(2)} kg chargeable
            </span>

            <span className="inline-flex items-center gap-1.5">
              {courier.availableForMode ? (
                <>
                  <CheckCircle2
                    className="h-3.5 w-3.5 text-emerald-400"
                    aria-hidden="true"
                  />
                  {isCodMode
                    ? 'COD available (demo)'
                    : courier.codSupported
                      ? 'Prepaid & COD available (demo)'
                      : 'Prepaid only (demo)'}
                </>
              ) : (
                <>
                  <XCircle className="h-3.5 w-3.5 text-red-400" aria-hidden="true" />
                  Prepaid only (COD unavailable in demo)
                </>
              )}
            </span>
          </div>
        </div>

        {/* Right: Demonstration Rate & Breakdown Toggle */}
        <div className="flex flex-row items-center justify-between gap-4 border-t border-white/10 pt-4 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
          <div className="sm:text-right">
            {courier.availableForMode ? (
              <>
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                  Illustrative Rate
                </span>
                <p className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                  &#8377;{courier.totalCost.toFixed(2)}
                </p>
                <p className="text-[11px] text-neutral-400">
                  Base &#8377;{courier.breakdown.baseShippingCharge.toFixed(2)} + &#8377;
                  {additionalCharges.toFixed(2)} charges/GST
                </p>
              </>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-300">
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Unavailable for COD
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowDetails((prev) => !prev)}
            aria-expanded={showDetails}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs font-bold text-white transition-colors hover:border-[#FF572F] hover:text-[#FF572F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF572F] cursor-pointer"
          >
            {showDetails ? (
              <>
                Hide Price Details
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            ) : (
              <>
                View Price Details
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>

      {showDetails && <PriceBreakdown breakdown={courier.breakdown} />}
    </article>
  );
}
