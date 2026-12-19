import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Info,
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
import { DEMO_COURIER_RECORDS } from '../data/demoCourierData';
import { compareCouriers } from '../utils/comparisonEngine';
import { filterAndSortSavedCourierResults } from '../components/dashboard/shipmentHistoryUiHelpers';
import {
  buildShowAllDomesticNavigationState,
  hasVerifiedLiveQuotes,
  resolveComparisonStatusBanner,
  resolveInitialCourierRecords,
  resolveLocationNavigationUpdate,
  resolvePartialFailureBanner,
  resolveZeroQuoteFailureState,
} from '../components/comparison/comparisonStatusHelpers';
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
  const isInitialMountRef = useRef(true);
  const skipNextLocationSyncRef = useRef(false);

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
  const [courierRecords, setCourierRecords] = useState(() =>
    resolveInitialCourierRecords(location.state)
  );
  const [savedCourierResults, setSavedCourierResults] = useState(() =>
    Array.isArray(location.state?.savedCourierResults) &&
    location.state.savedCourierResults.length > 0
      ? location.state.savedCourierResults
      : null
  );
  const [liveStatus, setLiveStatus] = useState(
    () => location.state?.liveStatus || null
  );
  const [sortBy, setSortBy] = useState('recommended');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [isEditing, setIsEditing] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      return;
    }

    if (skipNextLocationSyncRef.current) {
      skipNextLocationSyncRef.current = false;
      return;
    }

    const nextState = resolveLocationNavigationUpdate(location.state, {
      rawServiceParam,
      readStoredShipmentFn: readStoredShipment,
    });

    setActiveShipment(nextState.activeShipment);
    setSavedCourierResults(nextState.savedCourierResults);
    setCourierRecords(nextState.courierRecords);
    setLiveStatus(nextState.liveStatus);
    setIsEditing(nextState.isEditing);
    if (nextState.resetFilters) {
      setFilters(DEFAULT_FILTERS);
    }
  }, [location.key]);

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

  const isVerifiedLive = useMemo(
    () =>
      hasVerifiedLiveQuotes({
        hasActiveShipment: Boolean(activeShipment),
        liveStatus,
        courierRecords,
        savedCourierResults,
      }),
    [activeShipment, liveStatus, courierRecords, savedCourierResults]
  );

  const displayedCouriers = useMemo(() => {
    if (!isVerifiedLive) {
      return comparison.results.map((courier) =>
        courier.verifiedLive || courier.source === 'live'
          ? {
              ...courier,
              verifiedLive: false,
              source:
                courier.isDemonstration === false ? 'pre_priced' : 'demonstration',
            }
          : courier
      );
    }
    return comparison.results.map((courier) =>
      courier.isDemonstration === false
        ? { ...courier, source: 'live', verifiedLive: true }
        : courier
    );
  }, [comparison.results, isVerifiedLive]);

  const statusBanner = useMemo(
    () => resolveComparisonStatusBanner({ liveStatus, isVerifiedLive }),
    [liveStatus, isVerifiedLive]
  );

  const partialFailureBanner = useMemo(
    () => resolvePartialFailureBanner({ liveStatus, isVerifiedLive }),
    [liveStatus, isVerifiedLive]
  );

  const zeroQuoteFailure = useMemo(
    () =>
      resolveZeroQuoteFailureState({
        liveStatus,
        hasActiveShipment: Boolean(activeShipment),
      }),
    [liveStatus, activeShipment]
  );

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

  const handleComparisonReady = (shipment, couriers, nextLiveStatus = null) => {
    const nextCouriers = Array.isArray(couriers) ? couriers : [];
    setIsRefreshing(true);
    setActiveShipment(shipment);
    setSavedCourierResults(null);
    setLiveStatus(nextLiveStatus || null);
    setCourierRecords(nextCouriers);
    setFilters(DEFAULT_FILTERS);
    setIsEditing(false);

    const nextService =
      rawServiceParam?.toLowerCase() === 'cod' &&
      shipment.paymentMode === PAYMENT_MODES.COD &&
      shipment.shippingPreference === SHIPPING_PREFERENCES.DOMESTIC
        ? 'cod'
        : shipment.shippingPreference || SHIPPING_PREFERENCES.DOMESTIC;

    skipNextLocationSyncRef.current = true;
    navigate(`/compare?service=${nextService}`, {
      replace: true,
      state: { shipment, couriers: nextCouriers, liveStatus: nextLiveStatus || null },
    });

    setTimeout(() => {
      setIsRefreshing(false);
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 180);
  };

  const handleServicePreferenceChange = (nextPreference) => {
    skipNextLocationSyncRef.current = true;
    setSearchParams(
      { service: nextPreference },
      { replace: true, state: location.state }
    );
  };

  const handleShowAllDomestic = () => {
    setSavedCourierResults(null);
    let updatedShipment = activeShipment;
    if (activeShipment) {
      updatedShipment = {
        ...activeShipment,
        shippingPreference: SHIPPING_PREFERENCES.DOMESTIC,
      };
      setActiveShipment(updatedShipment);
      try {
        sessionStorage.setItem('shipora_last_shipment', JSON.stringify(updatedShipment));
      } catch {
        // ignore storage errors
      }
    }
    setFilters(DEFAULT_FILTERS);
    skipNextLocationSyncRef.current = true;
    setSearchParams(
      { service: SHIPPING_PREFERENCES.DOMESTIC },
      {
        replace: true,
        state: buildShowAllDomesticNavigationState(location.state, updatedShipment),
      }
    );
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

          {/* Comparison Source & Status Banner */}
          {statusBanner.showDemonstrationBanner && (
            <div
              role={
                statusBanner.variant === 'info' || statusBanner.variant === 'demo'
                  ? 'status'
                  : 'note'
              }
              data-testid="comparison-status-banner"
              data-variant={statusBanner.variant}
              className={
                statusBanner.variant === 'info'
                  ? 'mt-6 flex items-start gap-3 rounded-2xl border border-[#2563EB]/40 bg-[#17263B] p-4 text-xs leading-relaxed text-slate-200 shadow-sm sm:p-5 sm:text-sm'
                  : 'mt-6 flex items-start gap-3 rounded-2xl border border-[#FF8A24]/35 bg-[#FF8A24]/10 p-4 text-xs leading-relaxed text-amber-100 sm:text-sm'
              }
            >
              {statusBanner.variant === 'info' ? (
                <Info
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#20C997] sm:h-5 sm:w-5"
                  aria-hidden="true"
                />
              ) : (
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#FF8A24]"
                  aria-hidden="true"
                />
              )}
              <div className="min-w-0 space-y-1.5">
                {statusBanner.badge && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={
                        statusBanner.variant === 'info'
                          ? 'inline-flex items-center rounded-full border border-[#20C997]/35 bg-[#20C997]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#20C997]'
                          : 'inline-flex items-center rounded-full border border-[#FF8A24]/40 bg-[#FF8A24]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FF8A24]'
                      }
                    >
                      {statusBanner.badge}
                    </span>
                    {statusBanner.title && (
                      <h2 className="font-display text-sm font-bold text-white sm:text-base">
                        {statusBanner.title}
                      </h2>
                    )}
                  </div>
                )}
                {statusBanner.message && (
                  <p className="font-medium">{statusBanner.message}</p>
                )}
                {statusBanner.notice && (
                  <p
                    className={
                      statusBanner.message
                        ? 'text-xs text-slate-300'
                        : 'font-medium'
                    }
                  >
                    {statusBanner.notice}
                  </p>
                )}
              </div>
            </div>
          )}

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
                  onResetResults={() => {
                    setActiveShipment(null);
                    setLiveStatus(null);
                  }}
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
                      setLiveStatus(null);
                      setIsEditing(false);
                    }}
                  />
                </div>
              )}

              {/* Partial Provider Failure Warning Banner */}
              {partialFailureBanner.showPartialBanner && (
                <div
                  role="status"
                  aria-live="polite"
                  data-testid="partial-provider-warning-banner"
                  className="flex items-start gap-3 rounded-2xl border border-[#FF8A24]/45 bg-[#17263B] p-4 text-xs leading-relaxed text-amber-100 shadow-sm sm:p-5 sm:text-sm"
                >
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#FF8A24] sm:h-5 sm:w-5"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-full border border-[#FF8A24]/45 bg-[#FF8A24]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FF8A24]">
                        {partialFailureBanner.badge}
                      </span>
                      <h2 className="font-display text-sm font-bold text-white sm:text-base">
                        {partialFailureBanner.title}
                      </h2>
                    </div>
                    <p className="font-medium text-slate-200">
                      {partialFailureBanner.message}
                    </p>
                    {partialFailureBanner.warnings.length > 0 && (
                      <ul className="list-disc space-y-1 pl-4 text-xs text-slate-300">
                        {partialFailureBanner.warnings.map((warning) => (
                          <li key={warning}>{warning}</li>
                        ))}
                      </ul>
                    )}
                  </div>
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
                      {isVerifiedLive
                        ? partialFailureBanner.isPartialLive
                          ? 'available live courier options (partial provider coverage).'
                          : 'courier options.'
                        : 'demonstration tiers (illustrative examples only; live carrier availability is not verified).'}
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
              {!(displayedCouriers.length === 0 && !isVerifiedLive && zeroQuoteFailure) && (
                <ComparisonFilters
                  sortBy={sortBy}
                  onSortChange={setSortBy}
                  filters={filters}
                  onFilterChange={setFilters}
                  onResetFilters={() => setFilters(DEFAULT_FILTERS)}
                  priceBounds={comparison.priceBounds}
                  resultCount={displayedCouriers.length}
                  isLive={isVerifiedLive}
                  isPartialLive={partialFailureBanner.isPartialLive}
                />
              )}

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
                    {isVerifiedLive
                      ? 'Updating Shipora courier comparison...'
                      : 'Updating Shipora demonstration courier comparison...'}
                  </p>
                </div>
              ) : displayedCouriers.length === 0 && !isVerifiedLive && zeroQuoteFailure ? (
                /* Zero-Quote Backend Failure / Unavailable State */
                <div
                  role="alert"
                  data-testid="zero-quote-failure-state"
                  className="rounded-3xl border border-red-500/35 bg-[#17263B] p-8 text-center sm:p-10"
                >
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/15 text-red-400">
                    <AlertCircle className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h2 className="font-display mt-4 text-lg font-extrabold text-white sm:text-xl">
                    {zeroQuoteFailure.title}
                  </h2>
                  <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-300">
                    {zeroQuoteFailure.message}
                  </p>
                  {zeroQuoteFailure.warnings.length > 0 && (
                    <ul className="mx-auto mt-4 max-w-md list-disc space-y-1 pl-5 text-left text-xs text-slate-300">
                      {zeroQuoteFailure.warnings.map((warning) => (
                        <li key={warning}>{warning}</li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleFocusCalculator}
                      className="shipora-btn-primary inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-white hover:bg-[#1D4ED8] focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#17263B] cursor-pointer"
                    >
                      <RotateCcw className="shipora-btn-icon h-3.5 w-3.5" aria-hidden="true" />
                      Edit Shipment &amp; Retry
                    </button>
                  </div>
                </div>
              ) : displayedCouriers.length === 0 ? (
                /* No-Results State */
                <div className="rounded-3xl border border-white/10 bg-[#17263B] p-10 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/5 text-[#20C997]">
                    <SearchX className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h2 className="font-display mt-4 text-lg font-extrabold text-white">
                    {isVerifiedLive
                      ? 'No Courier Options Match Your Filters'
                      : 'No Demonstration Options Match Your Filters'}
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
                  {displayedCouriers.map((courier) => (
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
