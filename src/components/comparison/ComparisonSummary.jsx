import React from 'react';
import {
  MapPin,
  Scale,
  Box,
  CreditCard,
  Banknote,
  Truck,
  Pencil,
  ArrowLeft,
} from 'lucide-react';
import { PAYMENT_MODES, resolveServiceParam } from '../../config/shippingRules';

export default function ComparisonSummary({
  shipment,
  onEditShipment,
  onBackToCalculator,
  isEditing,
}) {
  if (!shipment) return null;

  const isCod = shipment.paymentMode === PAYMENT_MODES.COD;
  const preferenceLabel = resolveServiceParam(shipment.shippingPreference).label;

  return (
    <section
      aria-label="Shipment Summary"
      className="rounded-3xl border border-white/15 bg-[#17263B] p-5 text-white shadow-xl sm:p-6"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 lg:flex-row lg:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2563EB]/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#20C997]">
            Active Shipment Details
          </span>
          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-lg font-extrabold font-display sm:text-xl">
            <MapPin className="h-5 w-5 text-[#20C997]" aria-hidden="true" />
            <span>{shipment.pickupPin}</span>
            <span className="text-slate-400">&rarr;</span>
            <span>{shipment.deliveryPin}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onEditShipment}
            className="shipora-btn-primary inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] px-4 py-2 text-xs font-bold uppercase tracking-wide text-white hover:bg-[#1D4ED8] focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#17263B] cursor-pointer"
          >
            <Pencil className="shipora-btn-icon h-3.5 w-3.5" aria-hidden="true" />
            {isEditing ? 'Hide Editor' : 'Edit Shipment'}
          </button>

          <button
            type="button"
            onClick={onBackToCalculator}
            className="shipora-btn-secondary inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs font-bold uppercase tracking-wide text-white hover:border-[#2563EB]/70 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 focus-visible:ring-offset-[#17263B] cursor-pointer"
          >
            <ArrowLeft className="shipora-btn-arrow-left h-3.5 w-3.5" aria-hidden="true" />
            Back to Calculator
          </button>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        <div className="rounded-2xl border border-white/10 bg-[#101C2C]/70 p-3">
          <span className="block text-[11px] text-slate-400">Pickup PIN</span>
          <span className="font-display mt-0.5 block text-sm font-bold text-white">
            {shipment.pickupPin}
          </span>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#101C2C]/70 p-3">
          <span className="block text-[11px] text-slate-400">Delivery PIN</span>
          <span className="font-display mt-0.5 block text-sm font-bold text-white">
            {shipment.deliveryPin}
          </span>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#101C2C]/70 p-3">
          <span className="flex items-center gap-1 text-[11px] text-slate-400">
            <Scale className="h-3 w-3 text-[#20C997]" aria-hidden="true" />
            Actual Weight
          </span>
          <span className="font-display mt-0.5 block text-sm font-bold text-white">
            {shipment.actualWeightKg.toFixed(2)} kg
          </span>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#101C2C]/70 p-3">
          <span className="flex items-center gap-1 text-[11px] text-slate-400">
            <Box className="h-3 w-3 text-slate-400" aria-hidden="true" />
            Volumetric
          </span>
          <span className="font-display mt-0.5 block text-sm font-bold text-white">
            {shipment.volumetricWeightKg.toFixed(2)} kg
          </span>
        </div>

        <div className="rounded-2xl border border-[#2563EB]/45 bg-[#2563EB]/15 p-3">
          <span className="block text-[11px] font-medium text-slate-200">
            Chargeable Weight
          </span>
          <span className="font-display mt-0.5 block text-sm font-extrabold text-[#20C997]">
            {shipment.chargeableWeightKg.toFixed(2)} kg
          </span>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#101C2C]/70 p-3">
          <span className="flex items-center gap-1 text-[11px] text-slate-400">
            <Truck className="h-3 w-3 text-[#FF8A24]" aria-hidden="true" />
            Preference
          </span>
          <span className="font-display mt-0.5 block text-sm font-bold text-white">
            {preferenceLabel}
          </span>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#101C2C]/70 p-3">
          <span className="flex items-center gap-1 text-[11px] text-slate-400">
            {isCod ? (
              <Banknote className="h-3 w-3 text-[#FF8A24]" aria-hidden="true" />
            ) : (
              <CreditCard className="h-3 w-3 text-[#20C997]" aria-hidden="true" />
            )}
            Payment Mode
          </span>
          <span className="font-display mt-0.5 block text-sm font-bold text-white">
            {isCod ? 'COD' : 'Prepaid'}
          </span>
        </div>
      </div>
    </section>
  );
}
