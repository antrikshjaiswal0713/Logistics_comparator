import React from 'react';
import { Info } from 'lucide-react';

function formatInr(amount) {
  return `₹${Number(amount).toFixed(2)}`;
}

export default function PriceBreakdown({ breakdown }) {
  if (!breakdown) return null;

  const fuelPctLabel = Math.round((breakdown.fuelSurchargePct || 0) * 100);
  const gstPctLabel = Math.round((breakdown.gstPct || 0) * 100);

  return (
    <div className="mt-4 rounded-2xl border border-white/10 bg-black/45 p-4 text-xs animate-fade-in-up">
      <div className="flex items-center justify-between border-b border-white/10 pb-2">
        <span className="font-display font-bold uppercase tracking-wider text-neutral-200">
          Illustrative Price Breakdown
        </span>
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-neutral-300">
          Demo Tariff
        </span>
      </div>

      <dl className="mt-3 space-y-2 text-neutral-300">
        <div className="flex items-center justify-between">
          <dt>Base shipping charge</dt>
          <dd className="font-semibold text-white">
            {formatInr(breakdown.baseShippingCharge)}
          </dd>
        </div>

        <div className="flex items-center justify-between">
          <dt>Fuel surcharge ({fuelPctLabel}% illustrative)</dt>
          <dd className="font-semibold text-white">
            {formatInr(breakdown.fuelSurcharge)}
          </dd>
        </div>

        <div className="flex items-center justify-between">
          <dt>
            COD charge{' '}
            {breakdown.codCharge > 0 ? '(applicable for COD)' : '(not applicable)'}
          </dt>
          <dd className="font-semibold text-white">
            {formatInr(breakdown.codCharge)}
          </dd>
        </div>

        <div className="flex items-center justify-between">
          <dt>Other surcharges (illustrative handling)</dt>
          <dd className="font-semibold text-white">
            {formatInr(breakdown.otherSurcharges)}
          </dd>
        </div>

        <div className="flex items-center justify-between">
          <dt>GST ({gstPctLabel}% illustrative)</dt>
          <dd className="font-semibold text-white">
            {formatInr(breakdown.gstAmount)}
          </dd>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 pt-2.5 text-sm">
          <dt className="font-display font-bold text-white">
            Total illustrative shipping cost
          </dt>
          <dd className="font-display font-extrabold text-[#FF572F]">
            {formatInr(breakdown.totalCost)}
          </dd>
        </div>
      </dl>

      <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-neutral-400">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-400" aria-hidden="true" />
        <span>
          All amounts above are illustrative demonstration figures only and do not
          represent official carrier tariffs or universally applicable surcharges.
        </span>
      </p>
    </div>
  );
}
