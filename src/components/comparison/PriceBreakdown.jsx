import React from 'react';
import { Info } from 'lucide-react';

function formatInr(amount) {
  if (amount === null || amount === undefined || amount === '') return 'Not provided';
  const num = Number(amount);
  if (!Number.isFinite(num)) return 'Not provided';
  return `₹${num.toFixed(2)}`;
}

export default function PriceBreakdown({ breakdown, isLive = false }) {
  if (!breakdown) return null;

  const hasFuelPct =
    breakdown.fuelSurchargePct !== null &&
    breakdown.fuelSurchargePct !== undefined &&
    breakdown.fuelSurchargePct !== '' &&
    Number.isFinite(Number(breakdown.fuelSurchargePct));
  const fuelPctLabel = hasFuelPct
    ? Math.round(Number(breakdown.fuelSurchargePct) * 100)
    : null;

  const hasGstPct =
    breakdown.gstPct !== null &&
    breakdown.gstPct !== undefined &&
    breakdown.gstPct !== '' &&
    Number.isFinite(Number(breakdown.gstPct));
  const gstPctLabel = hasGstPct ? Math.round(Number(breakdown.gstPct) * 100) : null;

  return (
    <div className="mt-4 rounded-2xl border border-white/10 bg-[#101C2C]/80 p-4 text-xs animate-fade-in-up">
      <div className="flex items-center justify-between border-b border-white/10 pb-2">
        <span className="font-display font-bold uppercase tracking-wider text-slate-200">
          {isLive ? 'Price Breakdown' : 'Illustrative Price Breakdown'}
        </span>
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
          {isLive ? 'Live Quote' : 'Demo Tariff'}
        </span>
      </div>

      <dl className="mt-3 space-y-2 text-slate-300">
        <div className="flex items-center justify-between">
          <dt>Base shipping charge</dt>
          <dd className="font-semibold text-white">
            {formatInr(breakdown.baseShippingCharge)}
          </dd>
        </div>

        <div className="flex items-center justify-between">
          <dt>
            {hasFuelPct
              ? `Fuel surcharge (${fuelPctLabel}%${isLive ? '' : ' illustrative'})`
              : 'Fuel surcharge'}
          </dt>
          <dd className="font-semibold text-white">
            {formatInr(breakdown.fuelSurcharge)}
          </dd>
        </div>

        <div className="flex items-center justify-between">
          <dt>
            COD charge{' '}
            {breakdown.codCharge > 0
              ? '(applicable for COD)'
              : breakdown.codCharge === 0
                ? '(not applicable)'
                : '(not specified)'}
          </dt>
          <dd className="font-semibold text-white">
            {formatInr(breakdown.codCharge)}
          </dd>
        </div>

        <div className="flex items-center justify-between">
          <dt>
            Other surcharges{isLive ? '' : ' (illustrative handling)'}
          </dt>
          <dd className="font-semibold text-white">
            {formatInr(breakdown.otherSurcharges)}
          </dd>
        </div>

        <div className="flex items-center justify-between">
          <dt>
            {hasGstPct
              ? `GST (${gstPctLabel}%${isLive ? '' : ' illustrative'})`
              : 'GST'}
          </dt>
          <dd className="font-semibold text-white">
            {formatInr(breakdown.gstAmount)}
          </dd>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 pt-2.5 text-sm">
          <dt className="font-display font-bold text-white">
            {isLive ? 'Total shipping cost' : 'Total illustrative shipping cost'}
          </dt>
          <dd className="font-display font-extrabold text-[#20C997]">
            {formatInr(breakdown.totalCost)}
          </dd>
        </div>
      </dl>

      <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-400">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
        <span>
          {isLive
            ? 'Amounts reflect the provider quote breakdown returned for this shipment.'
            : 'All amounts above are illustrative demonstration figures only and do not represent official carrier tariffs or universally applicable surcharges.'}
        </span>
      </p>
    </div>
  );
}
