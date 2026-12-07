import React, { useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Scale,
  SearchX,
  RotateCcw,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import ShipmentCalculator from '../components/calculator/ShipmentCalculator';
import ComparisonSummary from '../components/comparison/ComparisonSummary';
import ComparisonFilters from '../components/comparison/ComparisonFilters';
import ComparisonCard from '../components/comparison/ComparisonCard';
import { DEMO_COURIER_RECORDS, DEMONSTRATION_NOTICE } from '../data/demoCourierData';
import { compareCouriers } from '../utils/comparisonEngine';

const DEFAULT_FILTERS = {
  maxPrice: '',
  maxDeliveryDays: 'all',
  paymentFilter: 'all',
};

function readStoredShipment() {
  try {
    const raw = sessionStorage.getItem('ratepulse_last_shipment');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function ComparePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const pickupInputRef = useRef(null);
  const resultsRef = useRef(null);

  const [activeShipment, setActiveShipment] = useState(
    () => location.state?.shipment || readStoredShipment()
  );
  const [courierRecords, setCourierRecords] = useState(
    () => location.state?.couriers || DEMO_COURIER_RECORDS
  );
  const [sortBy, setSortBy] = useState('recommended');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [isEditing, setIsEditing] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { comparison, engineError } = useMemo(() => {
    try {
      return {
        comparison: compareCouriers({
          shipment: activeShipment,
          couriers: courierRecords,
          sortBy,
          filters,
        }),
        engineError: '',
      };
    } catch (err) {
      return {
        comparison: {
          results: [],
          priceBounds: { min: 0, max: 0 },
          categoryWinners: {},
        },
        engineError:
          err?.message || 'Unable to compute comparison options for this shipment.',
      };
    }
  }, [activeShipment, courierRecords, sortBy, filters]);

  const handleFocusCalculator = () => {
    if (activeShipment && !isEditing) {
      setIsEditing(true);
    }
    setTimeout(() => {
      const el = document.getElementById('calculator');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      pickupInputRef.current?.focus();
    }, 100);
  };

  const handleComparisonReady = (shipment, couriers) => {
    setIsRefreshing(true);
    setActiveShipment(shipment);
    if (Array.isArray(couriers) && couriers.length > 0) {
      setCourierRecords(couriers);
    }
    setFilters(DEFAULT_FILTERS);
    setIsEditing(false);
    setTimeout(() => {
      setIsRefreshing(false);
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 180);
  };

  const handleBackToCalculator = () => {
    navigate('/#compare-rates', {
      state: {
        shipment: activeShipment,
        focusCalculator: true,
      },
    });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0B0B] text-white">
      <Navbar onFocusCalculator={handleFocusCalculator} />

      <main className="flex-1 pt-28 pb-20 sm:pt-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Page Header */}
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-[#FF572F]">
              Courier Comparison Results
            </span>
            <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              COMPARE YOUR SHIPPING OPTIONS
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-neutral-300 sm:text-base">
              Review available shipping options and choose what works best for your
              shipment.
            </p>
          </div>

          {/* Mandatory Demonstration Notice */}
          <div
            role="note"
            className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-100 sm:text-sm"
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-400"
              aria-hidden="true"
            />
            <p className="font-medium">{DEMONSTRATION_NOTICE}</p>
          </div>

          {!activeShipment ? (
            /* Empty / Initial State: Show Calculator + Instructions */
            <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <ShipmentCalculator
                  pickupInputRef={pickupInputRef}
                  onComparisonReady={handleComparisonReady}
                  onResetResults={() => setActiveShipment(null)}
                />
              </div>

              <div className="rounded-3xl border border-white/10 bg-[#141414] p-8 text-center sm:p-12 lg:col-span-6">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF572F]/15 text-[#FF572F]">
                  <Scale className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="font-display mt-4 text-xl font-extrabold text-white">
                  Enter Shipment Details to Compare
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-neutral-400">
                  Enter your pickup and delivery PIN codes, actual weight, dimensions, and
                  payment mode (or click <strong className="text-white">Sample</strong>)
                  and submit <strong className="text-white">COMPARE SHIPPING RATES</strong>{' '}
                  to view demonstration options sorted by price, speed, and value.
                </p>
              </div>
            </div>
          ) : (
            /* Active Results Workspace */
            <div ref={resultsRef} className="mt-8 space-y-6 scroll-mt-24">
              {/* Top Shipment Summary */}
              <ComparisonSummary
                shipment={activeShipment}
                isEditing={isEditing}
                onEditShipment={() => setIsEditing((prev) => !prev)}
                onBackToCalculator={handleBackToCalculator}
              />

              {/* Inline Edit Shipment Calculator Drawer */}
              {isEditing && (
                <div className="mx-auto max-w-3xl animate-fade-in-up">
                  <ShipmentCalculator
                    pickupInputRef={pickupInputRef}
                    initialShipment={activeShipment}
                    onComparisonReady={handleComparisonReady}
                    onResetResults={() => {
                      setActiveShipment(null);
                      setIsEditing(false);
                    }}
                  />
                </div>
              )}

              {/* Sorting and Filtering Controls */}
              <ComparisonFilters
                sortBy={sortBy}
                onSortChange={setSortBy}
                filters={filters}
                onFilterChange={setFilters}
                onResetFilters={() => setFilters(DEFAULT_FILTERS)}
                priceBounds={comparison.priceBounds}
                resultCount={comparison.results.length}
              />

              {/* Error State */}
              {engineError && (
                <div
                  role="alert"
                  className="flex items-center gap-2.5 rounded-2xl border border-red-500/35 bg-red-500/10 p-4 text-sm text-red-200"
                >
                  <AlertCircle className="h-5 w-5 shrink-0 text-red-400" aria-hidden="true" />
                  <span>{engineError}</span>
                </div>
              )}

              {/* Loading State */}
              {isRefreshing ? (
                <div className="flex flex-col items-center justify-center rounded-3xl border border-white/10 bg-[#141414] py-16 text-center">
                  <Loader2
                    className="h-8 w-8 animate-spin text-[#FF572F]"
                    aria-hidden="true"
                  />
                  <p className="mt-3 text-sm font-semibold text-neutral-200">
                    Updating demonstration courier comparison...
                  </p>
                </div>
              ) : comparison.results.length === 0 ? (
                /* No-Results State */
                <div className="rounded-3xl border border-white/10 bg-[#141414] p-10 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/5 text-[#FF572F]">
                    <SearchX className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h2 className="font-display mt-4 text-lg font-extrabold text-white">
                    No Demonstration Options Match Your Filters
                  </h2>
                  <p className="mx-auto mt-2 max-w-md text-sm text-neutral-400">
                    Try increasing your maximum price limit, widening the delivery window,
                    or switching payment availability back to All Modes.
                  </p>
                  <button
                    type="button"
                    onClick={() => setFilters(DEFAULT_FILTERS)}
                    className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#FF572F] px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-[#E54822] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reset Filters
                  </button>
                </div>
              ) : (
                /* Courier Comparison Cards */
                <div className="space-y-4">
                  {comparison.results.map((courier) => (
                    <ComparisonCard key={courier.id} courier={courier} />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
