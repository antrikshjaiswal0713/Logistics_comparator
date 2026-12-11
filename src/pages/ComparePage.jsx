import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Scale,
  SearchX,
  RotateCcw,
  AlertCircle,
  Loader2,
  Truck,
} from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import ShipmentCalculator from '../components/calculator/ShipmentCalculator';
import ComparisonSummary from '../components/comparison/ComparisonSummary';
import ComparisonFilters from '../components/comparison/ComparisonFilters';
import ComparisonCard from '../components/comparison/ComparisonCard';
import { DEMO_COURIER_RECORDS, DEMONSTRATION_NOTICE } from '../data/demoCourierData';
import { compareCouriers } from '../utils/comparisonEngine';
import { filterAndSortSavedCourierResults } from '../components/dashboard/shipmentHistoryUiHelpers';
import {
  PAYMENT_MODES,
  SHIPPING_PREFERENCES,
  resolveServiceParam,
} from '../config/shippingRules';

const DEFAULT_FILTERS = {
  maxPrice: '',
  maxDeliveryDays: 'all',
  paymentFilter: 'all',
};

function readStoredShipment() {
  try {
    const raw =
      sessionStorage.getItem('shipora_last_shipment') ||
      sessionStorage.getItem('ratepulse_last_shipment');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function ComparePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const pickupInputRef = useRef(null);
  const resultsRef = useRef(null);

  const rawServiceParam = searchParams.get('service');
  const resolvedService = useMemo(
    () => resolveServiceParam(rawServiceParam),
    [rawServiceParam]
  );

  const [activeShipment, setActiveShipment] = useState(() => {
    if (location.state?.openCalculator) return null;
    if (location.state?.shipment) return location.state.shipment;
    const stored = readStoredShipment();
    if (!stored) return null;
    if (rawServiceParam !== null) {
      const resolved = resolveServiceParam(rawServiceParam);
      if (resolved.serviceId === 'cod') {
        return stored.paymentMode === PAYMENT_MODES.COD ? stored : null;
      }
      if (
        (stored.shippingPreference || SHIPPING_PREFERENCES.DOMESTIC) !==
        resolved.shippingPreference
      ) {
        return null;
      }
    }
    return stored;
  });
  const [courierRecords, setCourierRecords] = useState(
    () => location.state?.couriers || DEMO_COURIER_RECORDS
  );
  const [savedCourierResults, setSavedCourierResults] = useState(() =>
    Array.isArray(location.state?.savedCourierResults) &&
    location.state.savedCourierResults.length > 0
      ? location.state.savedCourierResults
      : null
  );
  const [sortBy, setSortBy] = useState('recommended');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [isEditing, setIsEditing] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    if (location.state?.openCalculator) {
      setActiveShipment(null);
      setSavedCourierResults(null);
      setIsEditing(false);
    }
  }, [location.key, location.state?.openCalculator]);

  useEffect(() => {
    if (!activeShipment || location.state?.openCalculator) return;
    if (rawServiceParam === null) {
      const targetPreference =
        location.state?.shipment?.shippingPreference || SHIPPING_PREFERENCES.DOMESTIC;
      if (
        (activeShipment.shippingPreference || SHIPPING_PREFERENCES.DOMESTIC) !==
        targetPreference
      ) {
        setActiveShipment((prev) =>
          prev
            ? {
                ...prev,
                shippingPreference: targetPreference,
              }
            : prev
        );
      }
      return;
    }
    if (resolvedService.serviceId === 'cod') {
      if (
        activeShipment.paymentMode !== PAYMENT_MODES.COD ||
        (activeShipment.shippingPreference || SHIPPING_PREFERENCES.DOMESTIC) !==
          SHIPPING_PREFERENCES.DOMESTIC
      ) {
        setActiveShipment((prev) =>
          prev
            ? {
                ...prev,
                paymentMode: PAYMENT_MODES.COD,
                shippingPreference: SHIPPING_PREFERENCES.DOMESTIC,
              }
            : prev
        );
      }
      return;
    }
    if (
      (activeShipment.shippingPreference || SHIPPING_PREFERENCES.DOMESTIC) !==
      resolvedService.shippingPreference
    ) {
      setActiveShipment((prev) =>
        prev
          ? {
              ...prev,
              shippingPreference: resolvedService.shippingPreference,
            }
          : prev
      );
    }
  }, [rawServiceParam, resolvedService, activeShipment, location.state?.openCalculator]);

  const { comparison, engineError } = useMemo(() => {
    try {
      if (Array.isArray(savedCourierResults) && savedCourierResults.length > 0) {
        return {
          comparison: filterAndSortSavedCourierResults(
            savedCourierResults,
            sortBy,
            filters
          ),
          engineError: '',
        };
      }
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
  }, [activeShipment, courierRecords, savedCourierResults, sortBy, filters]);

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
    setSavedCourierResults(null);
    if (Array.isArray(couriers) && couriers.length > 0) {
      setCourierRecords(couriers);
    }
    setFilters(DEFAULT_FILTERS);
    setIsEditing(false);

    const nextService =
      rawServiceParam?.toLowerCase() === 'cod' &&
      shipment.paymentMode === PAYMENT_MODES.COD &&
      shipment.shippingPreference === SHIPPING_PREFERENCES.DOMESTIC
        ? 'cod'
        : shipment.shippingPreference || SHIPPING_PREFERENCES.DOMESTIC;

    navigate(`/compare?service=${nextService}`, {
      replace: true,
      state: { shipment, couriers },
    });

    setTimeout(() => {
      setIsRefreshing(false);
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 180);
  };

  const handleServicePreferenceChange = (nextPreference) => {
    setSearchParams({ service: nextPreference });
  };

  const handleShowAllDomestic = () => {
    setSavedCourierResults(null);
    if (activeShipment) {
      const updated = {
        ...activeShipment,
        shippingPreference: SHIPPING_PREFERENCES.DOMESTIC,
      };
      setActiveShipment(updated);
      try {
        sessionStorage.setItem('shipora_last_shipment', JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }
    }
    setFilters(DEFAULT_FILTERS);
    setSearchParams({ service: SHIPPING_PREFERENCES.DOMESTIC });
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
    <div className="flex min-h-screen flex-col bg-[#101C2C] text-white">
      <Navbar onFocusCalculator={handleFocusCalculator} />

      <main className="flex-1 pt-28 pb-20 sm:pt-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Page Header */}
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-[#FF8A24]">
              Courier Comparison Results
            </span>
            <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              COMPARE YOUR SHIPPING OPTIONS
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              Review available shipping options and choose what works best for your
              shipment.
            </p>
          </div>

          {/* Mandatory Demonstration Notice */}
          <div
            role="note"
            className="mt-6 flex items-start gap-3 rounded-2xl border border-[#FF8A24]/35 bg-[#FF8A24]/10 p-4 text-xs leading-relaxed text-amber-100 sm:text-sm"
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-[#FF8A24]"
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
                  initialShipment={
                    location.state?.openCalculator ? location.state?.shipment || null : null
                  }
                  serviceParam={rawServiceParam}
                  onServicePreferenceChange={handleServicePreferenceChange}
                  onComparisonReady={handleComparisonReady}
                  onResetResults={() => setActiveShipment(null)}
                />
              </div>

              <div className="rounded-3xl border border-white/10 bg-[#17263B] p-8 text-center sm:p-12 lg:col-span-6">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2563EB]/20 text-[#20C997]">
                  <Scale className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="font-display mt-4 text-xl font-extrabold text-white">
                  Enter Shipment Details to Compare
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-300">
                  Enter your pickup and delivery PIN codes, actual weight, dimensions,
                  shipping preference, and payment mode (or click{' '}
                  <strong className="text-white">Sample</strong>) and submit{' '}
                  <strong className="text-white">COMPARE SHIPPING RATES</strong> to view
                  demonstration options sorted by price, speed, and value.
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
                    serviceParam={rawServiceParam}
                    onServicePreferenceChange={handleServicePreferenceChange}
                    onComparisonReady={handleComparisonReady}
                    onResetResults={() => {
                      setActiveShipment(null);
                      setIsEditing(false);
                    }}
                  />
                </div>
              )}

              {/* Active Shipping Preference Filter Banner */}
              {(activeShipment.shippingPreference || SHIPPING_PREFERENCES.DOMESTIC) !==
                SHIPPING_PREFERENCES.DOMESTIC && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#2563EB]/40 bg-[#2563EB]/15 px-4 py-3 text-xs text-slate-100 sm:text-sm">
                  <div className="flex items-center gap-2">
                    <Truck className="h-4 w-4 shrink-0 text-[#20C997]" aria-hidden="true" />
                    <span>
                      Filtered to{' '}
                      <strong className="text-white">
                        {resolveServiceParam(activeShipment.shippingPreference).label}
                      </strong>{' '}
                      demonstration tiers (illustrative examples only; live carrier
                      availability is not verified).
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleShowAllDomestic}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#101C2C]/70 px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:border-[#2563EB] hover:text-[#20C997] cursor-pointer"
                  >
                    Show All Domestic Options
                  </button>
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
                <div className="flex flex-col items-center justify-center rounded-3xl border border-white/10 bg-[#17263B] py-16 text-center">
                  <Loader2
                    className="h-8 w-8 animate-spin text-[#2563EB]"
                    aria-hidden="true"
                  />
                  <p className="mt-3 text-sm font-semibold text-slate-200">
                    Updating Shipora demonstration courier comparison...
                  </p>
                </div>
              ) : comparison.results.length === 0 ? (
                /* No-Results State */
                <div className="rounded-3xl border border-white/10 bg-[#17263B] p-10 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/5 text-[#20C997]">
                    <SearchX className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h2 className="font-display mt-4 text-lg font-extrabold text-white">
                    No Demonstration Options Match Your Filters
                  </h2>
                  <p className="mx-auto mt-2 max-w-md text-sm text-slate-300">
                    Try increasing your maximum price limit, widening the delivery window,
                    switching payment availability back to All Modes, or viewing all
                    domestic options.
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setFilters(DEFAULT_FILTERS)}
                      className="shipora-btn-primary inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-white hover:bg-[#1D4ED8] focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#17263B] cursor-pointer"
                    >
                      <RotateCcw className="shipora-btn-icon h-3.5 w-3.5" aria-hidden="true" />
                      Reset Filters
                    </button>
                    {(activeShipment.shippingPreference || SHIPPING_PREFERENCES.DOMESTIC) !==
                      SHIPPING_PREFERENCES.DOMESTIC && (
                      <button
                        type="button"
                        onClick={handleShowAllDomestic}
                        className="shipora-btn-secondary inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-white hover:border-[#2563EB] hover:text-[#20C997] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 focus-visible:ring-offset-[#17263B] cursor-pointer"
                      >
                        Show All Domestic Options
                      </button>
                    )}
                  </div>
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
