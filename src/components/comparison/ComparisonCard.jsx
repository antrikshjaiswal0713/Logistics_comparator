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
  CHEAPEST: 'bg-[#20C997]/20 text-[#20C997] border-[#20C997]/35',
  FASTEST: 'bg-[#2563EB]/25 text-sky-200 border-[#2563EB]/45',
  'BEST VALUE': 'bg-[#FF8A24]/20 text-[#FF8A24] border-[#FF8A24]/40',
};

export default function ComparisonCard({ courier }) {
  const [showDetails, setShowDetails] = useState(false);

  const ModeIcon = MODE_ICONS[courier.shippingMode] || Package;
  const isCodMode = courier.effectivePaymentMode === PAYMENT_MODES.COD;
  const hasPrice = courier.totalCost !== null && Number.isFinite(courier.totalCost);
  const hasBreakdown = Boolean(courier.breakdown && typeof courier.breakdown === 'object');
  const hasEta = Number.isFinite(courier.minDays) && courier.minDays > 0;
  const hasMaxEta = Number.isFinite(courier.maxDays) && courier.maxDays > 0;
  const hasWeight = Number.isFinite(courier.chargeableWeightKg);
  const additionalChargeFields = hasBreakdown
    ? [
        courier.breakdown.fuelSurcharge,
        courier.breakdown.codCharge,
        courier.breakdown.otherSurcharges,
        courier.breakdown.gstAmount,
      ]
    : [];
  const hasCompleteAdditionalCharges =
    hasBreakdown &&
    additionalChargeFields.every(
      (val) => val !== null && val !== undefined && Number.isFinite(val)
    );
  const hasSomeAdditionalCharges =
    hasBreakdown &&
    additionalChargeFields.some(
      (val) => val !== null && val !== undefined && Number.isFinite(val)
    );
  const additionalCharges = hasCompleteAdditionalCharges
    ? additionalChargeFields.reduce((sum, val) => sum + val, 0)
    : null;
  const sourceBadgeLabel =
    courier.verifiedLive === true &&
    courier.isDemonstration === false &&
    courier.source === 'live'
      ? 'Live Quote'
      : courier.isDemonstration === false
        ? 'Pre-priced Quote'
        : 'Demonstration';

  return (
    <article
      className={`rounded-3xl border p-5 transition-all duration-200 sm:p-6 ${
        courier.availableForMode
          ? 'border-white/12 bg-[#17263B] hover:border-[#2563EB]/60'
          : 'border-white/5 bg-[#132033] opacity-75'
      }`}
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        {/* Left: Courier Identity, Dynamic Labels & Mode */}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-lg font-extrabold text-white sm:text-xl">
              {courier.name}
            </h3>
            <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-300">
              {sourceBadgeLabel}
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

          {(courier.serviceLabel || courier.notes) && (
            <p className="mt-1 text-xs text-slate-300">
              {[courier.serviceLabel, courier.notes].filter(Boolean).join(' • ')}
            </p>
          )}

          {/* Key Attributes Grid */}
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#101C2C]/65 px-3 py-2 text-xs text-slate-200">
              <Clock className="h-3.5 w-3.5 shrink-0 text-[#20C997]" aria-hidden="true" />
              <span>
                {hasEta ? (
                  <>
                    Est. {courier.minDays}
                    {hasMaxEta && courier.maxDays > courier.minDays
                      ? `–${courier.maxDays}`
                      : ''}{' '}
                    business {(hasMaxEta ? courier.maxDays : courier.minDays) === 1 ? 'day' : 'days'}
                    {courier.isDemonstration !== false ? ' (illustrative)' : ''}
                  </>
                ) : (
                  'Delivery estimate unavailable'
                )}
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#101C2C]/65 px-3 py-2 text-xs text-slate-200">
              <ModeIcon className="h-3.5 w-3.5 shrink-0 text-[#FF8A24]" aria-hidden="true" />
              <span>{courier.shippingMode ? `${courier.shippingMode} Mode` : 'Standard Mode'}</span>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#101C2C]/65 px-3 py-2 text-xs text-slate-200">
              <Scale className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" aria-hidden="true" />
              <span>
                {hasWeight ? `${courier.chargeableWeightKg.toFixed(2)} kg chargeable` : 'Weight N/A'}
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#101C2C]/65 px-3 py-2 text-xs text-slate-200">
              {courier.availableForMode ? (
                <>
                  <CheckCircle2
                    className="h-3.5 w-3.5 shrink-0 text-[#20C997]"
                    aria-hidden="true"
                  />
                  <span>
                    {isCodMode
                      ? courier.isDemonstration !== false
                        ? 'COD available (demo)'
                        : 'COD available'
                      : courier.codSupported === true
                        ? courier.isDemonstration !== false
                          ? 'Prepaid & COD available (demo)'
                          : 'Prepaid & COD available'
                        : courier.codSupported === false
                          ? courier.isDemonstration !== false
                            ? 'Prepaid only (demo)'
                            : 'Prepaid only'
                          : 'Prepaid available'}
                  </span>
                </>
              ) : (
                <>
                  <XCircle className="h-3.5 w-3.5 shrink-0 text-red-400" aria-hidden="true" />
                  <span>
                    {isCodMode && courier.codSupported !== true
                      ? 'Prepaid only (COD unavailable)'
                      : 'Unavailable for this shipment'}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right: Demonstration Rate & Breakdown Toggle */}
        <div className="flex flex-row items-center justify-between gap-4 border-t border-white/10 pt-4 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
          <div className="sm:text-right">
            {courier.availableForMode && hasPrice ? (
              <>
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                  {courier.isDemonstration !== false ? 'Illustrative Rate' : 'Estimated Rate'}
                </span>
                <p className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                  &#8377;{courier.totalCost.toFixed(2)}
                </p>
                {hasBreakdown && Number.isFinite(courier.breakdown.baseShippingCharge) ? (
                  hasCompleteAdditionalCharges ? (
                    <p className="text-[11px] text-slate-300">
                      Base &#8377;{courier.breakdown.baseShippingCharge.toFixed(2)} + &#8377;
                      {additionalCharges.toFixed(2)} charges/GST
                    </p>
                  ) : hasSomeAdditionalCharges ? (
                    <p className="text-[11px] text-slate-300">
                      Base &#8377;{courier.breakdown.baseShippingCharge.toFixed(2)} &bull;{' '}
                      Additional charges not fully itemized
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-300">
                      Base &#8377;{courier.breakdown.baseShippingCharge.toFixed(2)} &bull;{' '}
                      Charges/GST unavailable
                    </p>
                  )
                ) : hasBreakdown ? (
                  <p className="text-[11px] text-slate-300">
                    Charge breakdown not fully itemized
                  </p>
                ) : null}
              </>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-300">
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                {isCodMode && courier.codSupported !== true
                  ? 'Unavailable for COD'
                  : 'Rate unavailable'}
              </span>
            )}
          </div>

          {hasBreakdown && (
            <button
              type="button"
              onClick={() => setShowDetails((prev) => !prev)}
              aria-expanded={showDetails}
              className="shipora-btn-secondary inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs font-bold text-white hover:border-[#2563EB] hover:bg-[#2563EB] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 focus-visible:ring-offset-[#17263B] cursor-pointer"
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
          )}
        </div>
      </div>

      {showDetails && hasBreakdown && (
        <PriceBreakdown
          breakdown={courier.breakdown}
          isLive={
            courier.verifiedLive === true &&
            courier.isDemonstration === false &&
            courier.source === 'live'
          }
        />
      )}
    </article>
  );
}
