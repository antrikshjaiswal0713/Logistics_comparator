import React from 'react';
import { ArrowUpDown, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { PAYMENT_MODES } from '../../config/shippingRules';

const SORT_OPTIONS = [
  { id: 'recommended', label: 'Recommended' },
  { id: 'cheapest', label: 'Cheapest First' },
  { id: 'fastest', label: 'Fastest Delivery' },
  { id: 'best_value', label: 'Best Value' },
];

const DELIVERY_OPTIONS = [
  { id: 'all', label: 'Any Speed' },
  { id: '2', label: '1–2 Days' },
  { id: '3', label: 'Up to 3 Days' },
  { id: '5', label: 'Up to 5 Days' },
];

const PAYMENT_FILTERS = [
  { id: 'all', label: 'All Modes' },
  { id: PAYMENT_MODES.PREPAID, label: 'Prepaid' },
  { id: PAYMENT_MODES.COD, label: 'COD' },
];

export default function ComparisonFilters({
  sortBy,
  onSortChange,
  filters,
  onFilterChange,
  onResetFilters,
  priceBounds,
  resultCount,
}) {
  const sliderMin = Math.max(50, priceBounds.min || 50);
  const sliderMax = Math.max(sliderMin + 50, priceBounds.max || 500);
  const activeMaxPrice =
    filters.maxPrice !== '' && filters.maxPrice !== null
      ? Number(filters.maxPrice)
      : sliderMax;

  const hasActiveFilters =
    filters.maxPrice !== '' ||
    filters.maxDeliveryDays !== 'all' ||
    filters.paymentFilter !== 'all';

  return (
    <section
      aria-label="Sort and Filter Options"
      className="rounded-3xl border border-white/12 bg-[#141414] p-5 text-white"
    >
      {/* Top Row: Sort Pills & Count */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-neutral-400 mr-1">
            <ArrowUpDown className="h-3.5 w-3.5 text-[#FF572F]" aria-hidden="true" />
            Sort By
          </span>
          {SORT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSortChange(opt.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                sortBy === opt.id
                  ? 'bg-[#FF572F] text-white shadow-sm shadow-[#FF572F]/30'
                  : 'bg-white/5 text-neutral-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 lg:justify-end">
          <span className="text-xs font-medium text-neutral-400">
            Showing <strong className="text-white">{resultCount}</strong> demonstration{' '}
            {resultCount === 1 ? 'option' : 'options'}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-neutral-200 transition-colors hover:border-[#FF572F] hover:text-[#FF572F] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Bottom Row: Filters */}
      <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-3">
        {/* Maximum Price Filter */}
        <div>
          <div className="flex items-center justify-between gap-2 text-xs">
            <label
              htmlFor="filter-max-price"
              className="inline-flex items-center gap-1.5 font-semibold text-neutral-300"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#FF572F]" aria-hidden="true" />
              Max Illustrative Price
            </label>
            <span className="font-display font-bold text-white">
              {filters.maxPrice !== '' ? `Up to ₹${activeMaxPrice}` : 'Any'}
            </span>
          </div>
          <input
            id="filter-max-price"
            type="range"
            min={sliderMin}
            max={sliderMax}
            step={5}
            value={Math.min(Math.max(activeMaxPrice, sliderMin), sliderMax)}
            onChange={(e) =>
              onFilterChange({ ...filters, maxPrice: Number(e.target.value) })
            }
            className="mt-2.5 h-2 w-full cursor-pointer appearance-none rounded-lg bg-white/15 accent-[#FF572F]"
          />
          <div className="mt-1 flex justify-between text-[10px] text-neutral-500">
            <span>&#8377;{sliderMin}</span>
            <span>&#8377;{sliderMax}</span>
          </div>
        </div>

        {/* Delivery Time Filter */}
        <div>
          <span className="block text-xs font-semibold text-neutral-300">
            Delivery Time
          </span>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {DELIVERY_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  onFilterChange({ ...filters, maxDeliveryDays: opt.id })
                }
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  filters.maxDeliveryDays === opt.id
                    ? 'bg-white text-[#0B0B0B]'
                    : 'bg-white/5 text-neutral-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Prepaid / COD Filter */}
        <div>
          <span className="block text-xs font-semibold text-neutral-300">
            Payment Availability
          </span>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {PAYMENT_FILTERS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  onFilterChange({ ...filters, paymentFilter: opt.id })
                }
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  filters.paymentFilter === opt.id
                    ? 'bg-white text-[#0B0B0B]'
                    : 'bg-white/5 text-neutral-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
