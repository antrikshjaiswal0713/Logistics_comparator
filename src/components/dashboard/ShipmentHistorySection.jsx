import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Box,
  Calculator,
  Calendar,
  Clock,
  Info,
  Loader2,
  MapPin,
  Package,
  Pencil,
  RefreshCw,
  Scale,
  Trash2,
} from 'lucide-react';
import {
  formatBillingBasisLabel,
  formatCalculationDate,
  formatIllustrativePrice,
  formatPaymentModeLabel,
  formatPreferenceLabel,
} from './shipmentHistoryUiHelpers';

/**
 * Displays the authenticated user's saved shipment calculations inside the
 * My Shipments dashboard view with loading, error, empty, reopen, edit-input,
 * and confirmed delete states.
 */
export default function ShipmentHistorySection({
  calculations = [],
  isLoading = false,
  error = '',
  deletingId = '',
  deleteError = '',
  onRefresh,
  onViewComparison,
  onEditInputs,
  onDeleteCalculation,
  onBackToOverview,
}) {
  const [confirmDeleteId, setConfirmDeleteId] = useState('');

  const handleConfirmDelete = async (calculationId) => {
    await onDeleteCalculation?.(calculationId);
    setConfirmDeleteId((prev) => (prev === calculationId ? '' : prev));
  };

  return (
    <section
      aria-labelledby="my-shipments-heading"
      className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-6 lg:p-7"
    >
      {/* Header Bar */}
      <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:gap-4 sm:pb-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              id="my-shipments-heading"
              className="font-display text-lg font-bold text-[#101C2C] sm:text-xl"
            >
              Saved Shipment Calculations
            </h2>
            <span className="rounded-full border border-slate-200 bg-[#F1F5F9] px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              {calculations.length} {calculations.length === 1 ? 'record' : 'records'}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 sm:mt-1.5 sm:text-sm">
            Review past PIN-to-PIN comparisons, reopen courier estimates, or reload inputs into
            the calculator.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              className="shipora-btn-secondary inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#101C2C] hover:border-[#2563EB] hover:text-[#2563EB] disabled:opacity-60 sm:px-4 sm:py-2 sm:text-sm cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${isLoading ? 'animate-spin text-[#2563EB]' : ''}`}
                aria-hidden="true"
              />
              Refresh
            </button>
          )}
          <button
            type="button"
            onClick={onBackToOverview}
            className="shipora-btn-secondary inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#101C2C] hover:border-slate-300 sm:px-4 sm:py-2 sm:text-sm cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            Overview
          </button>
        </div>
      </div>

      {/* Delete error notice */}
      {deleteError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 sm:text-sm"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <span>{deleteError}</span>
        </div>
      )}

      {/* Loading State */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#2563EB]" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-600">
            Loading your saved shipment calculations...
          </p>
        </div>
      ) : error ? (
        /* Error State */
        <div
          role="alert"
          className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50/70 px-5 py-10 text-center"
        >
          <AlertCircle className="h-7 w-7 text-red-600" aria-hidden="true" />
          <h3 className="font-display mt-3 text-base font-bold text-[#101C2C]">
            Unable to load saved calculations
          </h3>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-red-800 sm:text-sm">
            {error}
          </p>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="shipora-btn-secondary mt-4 inline-flex items-center gap-2 rounded-full border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 sm:text-sm cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Try Again
            </button>
          )}
        </div>
      ) : calculations.length === 0 ? (
        /* Empty State */
        <div className="mx-auto max-w-lg py-8 text-center sm:py-10">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#20C997]/15 text-[#129972] sm:h-14 sm:w-14">
            <Package className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
          </div>
          <h3 className="font-display mt-4 text-lg font-bold text-[#101C2C] sm:text-xl">
            No Saved Calculations Yet
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-slate-500 sm:text-sm">
            Run a shipment comparison while signed in and your PIN route, weight breakdown, and
            courier results will be saved here automatically.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/compare"
              className="shipora-btn-primary inline-flex items-center gap-2 rounded-full bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <Calculator className="h-4 w-4" aria-hidden="true" />
              Open Rate Calculator
            </Link>
          </div>
        </div>
      ) : (
        /* Saved History List */
        <div className="mt-5 space-y-4">
          {calculations.map((row) => {
            const isDeleting = deletingId === row.id;
            const isConfirming = confirmDeleteId === row.id;
            const formattedPrice = formatIllustrativePrice(row.cheapest_price);
            const isDemo = (row.comparison_source || 'demonstration') === 'demonstration';

            return (
              <article
                key={row.id}
                className="rounded-2xl border border-slate-200/90 bg-[#F1F5F9]/55 p-4 transition-shadow hover:shadow-sm sm:p-5"
              >
                {/* Top Row: Route, Badges & Date */}
                <div className="flex flex-col justify-between gap-2.5 border-b border-slate-200/75 pb-3.5 sm:flex-row sm:items-center">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-base font-extrabold text-[#101C2C] sm:text-lg">
                      <MapPin className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                      {row.pickup_pin} &rarr; {row.delivery_pin}
                    </span>

                    <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-[#101C2C]">
                      {formatPaymentModeLabel(row.payment_mode)}
                    </span>

                    <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-[#2563EB]">
                      {formatPreferenceLabel(row.shipping_preference)}
                    </span>

                    {isDemo && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                        <Info className="h-3 w-3" aria-hidden="true" />
                        Demonstration
                      </span>
                    )}
                  </div>

                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    {formatCalculationDate(row.created_at, true)}
                  </span>
                </div>

                {/* Middle Row: Specs Grid */}
                <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  <div className="rounded-xl bg-white p-3 border border-slate-200/70">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Actual Weight
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#101C2C]">
                      {row.actual_weight_kg} kg
                    </p>
                  </div>

                  <div className="rounded-xl bg-white p-3 border border-slate-200/70">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Volumetric Wt
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#101C2C]">
                      {row.volumetric_weight_kg} kg
                    </p>
                  </div>

                  <div className="rounded-xl bg-white p-3 border border-[#2563EB]/25">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                      Chargeable Wt
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-sm font-extrabold text-[#101C2C]">
                      <Scale className="h-3.5 w-3.5 text-[#20C997]" aria-hidden="true" />
                      {row.chargeable_weight_kg} kg
                    </p>
                  </div>

                  <div className="rounded-xl bg-white p-3 border border-slate-200/70">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Billing Basis
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#101C2C]">
                      {formatBillingBasisLabel(row.billing_basis)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-white p-3 border border-slate-200/70">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Dimensions
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-sm font-bold text-[#101C2C]">
                      <Box className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      {row.length_cm}&times;{row.width_cm}&times;{row.height_cm} cm
                    </p>
                  </div>

                  <div className="rounded-xl bg-white p-3 border border-slate-200/70">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {isDemo ? 'Lowest Demo Price' : 'Lowest Price'}
                    </p>
                    <p className="mt-1 text-sm font-extrabold text-[#101C2C]">
                      {formattedPrice || 'Unavailable'}
                    </p>
                    {row.fastest_days && (
                      <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        From {row.fastest_days} {row.fastest_days === 1 ? 'day' : 'days'}
                      </p>
                    )}
                  </div>
                </div>

                {/* Action Row */}
                <div className="mt-4 flex flex-col justify-between gap-2.5 pt-1 sm:flex-row sm:items-center">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => onViewComparison?.(row)}
                      className="shipora-btn-primary inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60 sm:text-sm cursor-pointer"
                    >
                      View Comparison
                      <ArrowUpRight className="shipora-btn-arrow h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => onEditInputs?.(row)}
                      className="shipora-btn-secondary inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#101C2C] hover:border-[#2563EB] hover:text-[#2563EB] disabled:opacity-60 sm:text-sm cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit Inputs
                    </button>
                  </div>

                  {isConfirming ? (
                    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5">
                      <span className="text-xs font-semibold text-red-900">
                        Delete calculation?
                      </span>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => handleConfirmDelete(row.id)}
                        className="inline-flex items-center gap-1 rounded-full bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
                      >
                        {isDeleting ? (
                          <>
                            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                            Deleting...
                          </>
                        ) : (
                          'Confirm'
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => setConfirmDeleteId('')}
                        className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => setConfirmDeleteId(row.id)}
                      className="inline-flex items-center gap-1.5 self-start rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition-colors hover:border-red-200 hover:bg-red-50 disabled:opacity-60 sm:self-auto cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
