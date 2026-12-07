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
      className="rounded-3xl border border-white/15 bg-[#141414] p-5 text-white shadow-xl sm:p-6"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 lg:flex-row lg:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF572F]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FF572F]">
            Active Shipment Details
          </span>
          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-lg font-extrabold font-display sm:text-xl">
            <MapPin className="h-5 w-5 text-[#FF572F]" aria-hidden="true" />
            <span>{shipment.pickupPin}</span>
            <span className="text-neutral-500">&rarr;</span>
            <span>{shipment.deliveryPin}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onEditShipment}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FF572F] px-4 py-2 text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-[#E54822] focus:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            {isEditing ? 'Hide Editor' : 'Edit Shipment'}
          </button>

          <button
            type="button"
            onClick={onBackToCalculator}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs font-bold uppercase tracking-wide text-white transition-colors hover:border-white/40 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF572F] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Calculator
          </button>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
        <div className="rounded-2xl border border-white/10 bg-black/30 p-3">
          <span className="block text-[11px] text-neutral-400">Pickup PIN</span>
          <span className="font-display mt-0.5 block text-sm font-bold text-white">
            {shipment.pickupPin}
          </span>
        </div>

        <div className="rounded-2xl border border-white/10 bg-black/30 p-3">
          <span className="block text-[11px] text-neutral-400">Delivery PIN</span>
          <span className="font-display mt-0.5 block text-sm font-bold text-white">
            {shipment.deliveryPin}
          </span>
        </div>

        <div className="rounded-2xl border border-white/10 bg-black/30 p-3">
          <span className="flex items-center gap-1 text-[11px] text-neutral-400">
            <Scale className="h-3 w-3 text-[#FF572F]" aria-hidden="true" />
            Actual Weight
          </span>
          <span className="font-display mt-0.5 block text-sm font-bold text-white">
            {shipment.actualWeightKg.toFixed(2)} kg
          </span>
        </div>

        <div className="rounded-2xl border border-white/10 bg-black/30 p-3">
          <span className="flex items-center gap-1 text-[11px] text-neutral-400">
            <Box className="h-3 w-3 text-neutral-400" aria-hidden="true" />
            Volumetric
          </span>
          <span className="font-display mt-0.5 block text-sm font-bold text-white">
            {shipment.volumetricWeightKg.toFixed(2)} kg
          </span>
        </div>

        <div className="rounded-2xl border border-[#FF572F]/35 bg-[#FF572F]/10 p-3">
          <span className="block text-[11px] font-medium text-neutral-200">
            Chargeable Weight
          </span>
          <span className="font-display mt-0.5 block text-sm font-extrabold text-[#FF572F]">
            {shipment.chargeableWeightKg.toFixed(2)} kg
          </span>
        </div>

        <div className="rounded-2xl border border-white/10 bg-black/30 p-3">
          <span className="flex items-center gap-1 text-[11px] text-neutral-400">
            <Truck className="h-3 w-3 text-[#FF572F]" aria-hidden="true" />
            Preference
          </span>
          <span className="font-display mt-0.5 block text-sm font-bold text-white">
            {preferenceLabel}
          </span>
        </div>

        <div className="rounded-2xl border border-white/10 bg-black/30 p-3">
          <span className="flex items-center gap-1 text-[11px] text-neutral-400">
            {isCod ? (
              <Banknote className="h-3 w-3 text-[#FF572F]" aria-hidden="true" />
            ) : (
              <CreditCard className="h-3 w-3 text-[#FF572F]" aria-hidden="true" />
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
