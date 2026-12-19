import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  Scale,
  Ruler,
  CreditCard,
  Banknote,
  Truck,
  ArrowRight,
  Info,
  RotateCcw,
  Sparkles,
  Loader2,
  AlertCircle,
  Clock,
} from 'lucide-react';
import {
  DEFAULT_VOLUMETRIC_DIVISOR,
  PAYMENT_MODES,
  SHIPPING_PREFERENCES,
  SHIPPING_PREFERENCE_OPTIONS,
  WEIGHT_RULE_DISCLAIMER,
  resolveServiceParam,
} from '../../config/shippingRules';
import {
  calculateVolumetricWeight,
  calculateChargeableWeight,
  validateShipmentInput,
} from '../../utils/weightCalculator';
import { prepareShipmentComparison } from '../../services/comparisonApi';
import { saveShipmentCalculation } from '../../services/shipmentHistoryService';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import {
  buildRateLimitAnnouncement,
  buildRateLimitStateFromError,
  getOrCreateCalculationAttemptId,
  persistShipmentCalculationSafely,
  resolveRateLimitStateOnValidationFailure,
  shouldPersistComparisonResponse,
} from './shipmentSubmissionHelpers';

const INITIAL_FORM = {
  pickupPin: '',
  deliveryPin: '',
  weightKg: '',
  lengthCm: '',
  widthCm: '',
  heightCm: '',
  shippingPreference: SHIPPING_PREFERENCES.DOMESTIC,
  paymentMode: PAYMENT_MODES.PREPAID,
};

const SAMPLE_FORM = {
  pickupPin: '110001',
  deliveryPin: '400001',
  weightKg: '1.2',
  lengthCm: '28',
  widthCm: '22',
  heightCm: '15',
  shippingPreference: SHIPPING_PREFERENCES.DOMESTIC,
  paymentMode: PAYMENT_MODES.PREPAID,
};

export default function ShipmentCalculator({
  pickupInputRef,
  onComparisonReady,
  onResetResults,
  initialShipment,
  serviceParam,
  onServicePreferenceChange,
}) {
  const navigate = useNavigate();
  const { user, session, isAuthenticated } = useAuth();
  const prevServiceParamRef = useRef(serviceParam);
  const submitLockRef = useRef(false);
  const pendingCalculationRef = useRef({ signature: '', id: '' });
  const [form, setForm] = useState(() => {
    const resolved = resolveServiceParam(serviceParam);
    if (initialShipment) {
      return {
        pickupPin: initialShipment.pickupPin || '',
        deliveryPin: initialShipment.deliveryPin || '',
        weightKg: String(initialShipment.actualWeightKg ?? ''),
        lengthCm: String(initialShipment.dimensionsCm?.length ?? ''),
        widthCm: String(initialShipment.dimensionsCm?.width ?? ''),
        heightCm: String(initialShipment.dimensionsCm?.height ?? ''),
        shippingPreference:
          initialShipment.shippingPreference || resolved.shippingPreference,
        paymentMode:
          initialShipment.paymentMode || resolved.paymentMode || PAYMENT_MODES.PREPAID,
      };
    }
    return {
      ...INITIAL_FORM,
      shippingPreference: resolved.shippingPreference,
      paymentMode: resolved.paymentMode || INITIAL_FORM.paymentMode,
    };
  });
  const [errors, setErrors] = useState({});
  const [showRuleInfo, setShowRuleInfo] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [rateLimitState, setRateLimitState] = useState(null);

  useEffect(() => {
    if (!initialShipment) return;
    setForm({
      pickupPin: initialShipment.pickupPin || '',
      deliveryPin: initialShipment.deliveryPin || '',
      weightKg: String(initialShipment.actualWeightKg ?? ''),
      lengthCm: String(initialShipment.dimensionsCm?.length ?? ''),
      widthCm: String(initialShipment.dimensionsCm?.width ?? ''),
      heightCm: String(initialShipment.dimensionsCm?.height ?? ''),
      shippingPreference:
        initialShipment.shippingPreference || SHIPPING_PREFERENCES.DOMESTIC,
      paymentMode: initialShipment.paymentMode || PAYMENT_MODES.PREPAID,
    });
    setErrors({});
    setSubmitError('');
    setRateLimitState(null);
    pendingCalculationRef.current = { signature: '', id: '' };
  }, [initialShipment]);

  useEffect(() => {
    if (serviceParam === prevServiceParamRef.current) return;
    prevServiceParamRef.current = serviceParam;
    if (serviceParam === undefined) return;
    const resolved = resolveServiceParam(serviceParam);
    setForm((prev) => ({
      ...prev,
      shippingPreference: resolved.shippingPreference,
      ...(resolved.paymentMode ? { paymentMode: resolved.paymentMode } : {}),
    }));
    setErrors((prev) =>
      prev.shippingPreference || prev.paymentMode
        ? { ...prev, shippingPreference: undefined, paymentMode: undefined }
        : prev
    );
  }, [serviceParam]);

  useEffect(() => {
    if (!rateLimitState || rateLimitState.remainingSeconds <= 0) return undefined;
    const timerId = setTimeout(() => {
      setRateLimitState((prev) => {
        if (!prev) return null;
        const nextRemaining = Math.max(0, prev.remainingSeconds - 1);
        return {
          ...prev,
          remainingSeconds: nextRemaining,
          readyToRetry: nextRemaining === 0,
        };
      });
    }, 1000);
    return () => clearTimeout(timerId);
  }, [rateLimitState]);

  const liveVolumetricWeight = useMemo(
    () =>
      calculateVolumetricWeight(
        form.lengthCm,
        form.widthCm,
        form.heightCm,
        DEFAULT_VOLUMETRIC_DIVISOR
      ),
    [form.lengthCm, form.widthCm, form.heightCm]
  );

  const liveChargeableWeight = useMemo(
    () => calculateChargeableWeight(form.weightKg, liveVolumetricWeight),
    [form.weightKg, liveVolumetricWeight]
  );

  const handlePinChange = (field) => (e) => {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 6);
    setForm((prev) => ({ ...prev, [field]: digitsOnly }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleNumericChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handlePaymentModeChange = (mode) => {
    setForm((prev) => ({ ...prev, paymentMode: mode }));
    if (errors.paymentMode) {
      setErrors((prev) => ({ ...prev, paymentMode: undefined }));
    }
  };

  const handleShippingPreferenceChange = (e) => {
    const nextPreference = e.target.value;
    setForm((prev) => ({ ...prev, shippingPreference: nextPreference }));
    if (errors.shippingPreference) {
      setErrors((prev) => ({ ...prev, shippingPreference: undefined }));
    }
    onServicePreferenceChange?.(nextPreference);
  };

  const handleFillSample = () => {
    setForm((prev) => ({
      ...SAMPLE_FORM,
      shippingPreference: prev.shippingPreference,
      paymentMode: prev.paymentMode,
    }));
    setErrors({});
    setSubmitError('');
    setRateLimitState(null);
  };

  const handleReset = () => {
    const resolved = resolveServiceParam(serviceParam);
    setForm({
      ...INITIAL_FORM,
      shippingPreference: resolved.shippingPreference,
      paymentMode: resolved.paymentMode || INITIAL_FORM.paymentMode,
    });
    setErrors({});
    setSubmitError('');
    setRateLimitState(null);
    setShowRuleInfo(false);
    pendingCalculationRef.current = { signature: '', id: '' };
    try {
      sessionStorage.removeItem('shipora_last_shipment');
      sessionStorage.removeItem('ratepulse_last_shipment');
    } catch {
      // ignore storage errors
    }
    onResetResults?.();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLockRef.current) return;
    if (rateLimitState?.remainingSeconds > 0) return;
    setSubmitError('');

    const validation = validateShipmentInput(form);
    if (!validation.isValid) {
      setErrors(validation.errors);
      setRateLimitState((prev) => resolveRateLimitStateOnValidationFailure(prev));
      return;
    }

    setErrors({});
    setRateLimitState(null);
    submitLockRef.current = true;
    setIsSubmitting(true);
    const clientCalculationId = getOrCreateCalculationAttemptId(
      pendingCalculationRef,
      form
    );

    try {
      const response = await prepareShipmentComparison(form, {
        isAuthenticated,
        session,
        client: supabase,
      });

      if (response.status === 'error') {
        if (
          response.error?.fieldErrors &&
          typeof response.error.fieldErrors === 'object'
        ) {
          setErrors((prev) => ({ ...prev, ...response.error.fieldErrors }));
        }
        setRateLimitState(buildRateLimitStateFromError(response.error));
        setSubmitError(
          response.error?.message ||
            'Unable to process shipment details. Please try again.'
        );
        return;
      }

      const comparisonSource =
        response.isLive === true &&
        response.source === 'live' &&
        Array.isArray(response.couriers) &&
        response.couriers.length > 0
          ? 'live'
          : 'demonstration';

      try {
        sessionStorage.setItem(
          'shipora_last_shipment',
          JSON.stringify(response.shipment)
        );
      } catch {
        // ignore storage errors
      }

      // Save completed calculation asynchronously for authenticated users without blocking results
      if (shouldPersistComparisonResponse(response)) {
        void persistShipmentCalculationSafely({
          isAuthenticated,
          user,
          client: supabase,
          shipment: response.shipment,
          couriers: response.couriers,
          clientCalculationId,
          source: comparisonSource,
          saveFn: saveShipmentCalculation,
        });
      }

      if (onComparisonReady) {
        onComparisonReady(response.shipment, response.couriers, response.liveStatus);
      } else {
        navigate(`/compare?service=${response.shipment.shippingPreference}`, {
          state: {
            shipment: response.shipment,
            couriers: response.couriers,
            liveStatus: response.liveStatus,
          },
        });
      }
    } catch (err) {
      setSubmitError(
        err?.message || 'Unable to process shipment details. Please try again.'
      );
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const selectedPreferenceLabel =
    SHIPPING_PREFERENCE_OPTIONS.find((opt) => opt.id === form.shippingPreference)
      ?.label || 'Domestic Shipping';
  const isCodMode = form.paymentMode === PAYMENT_MODES.COD;
  const selectedServiceLabel =
    typeof serviceParam === 'string' &&
    serviceParam.trim().toLowerCase() === 'cod' &&
    isCodMode &&
    form.shippingPreference === SHIPPING_PREFERENCES.DOMESTIC
      ? 'COD Shipping (Cash on Delivery)'
      : isCodMode
        ? `${selectedPreferenceLabel} • COD`
        : selectedPreferenceLabel;

  const inputBaseClass = (hasError) =>
    `min-w-0 w-full rounded-xl border bg-slate-50/70 px-3 py-2.5 text-sm font-medium text-[#101C2C] placeholder:text-slate-400 transition-all duration-150 focus:bg-white focus:outline-none focus:ring-4 sm:px-3.5 ${
      hasError
        ? 'border-red-500 bg-red-50/30 focus:border-red-500 focus:ring-red-500/20'
        : 'border-slate-200 hover:border-slate-300 focus:border-[#2563EB] focus:ring-[#2563EB]/15 focus:shadow-sm'
    }`;

  return (
    <div
      id="calculator"
      className="relative w-full overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-5 text-[#101C2C] shadow-2xl shadow-[#101C2C]/45 sm:p-7"
    >
      <div
        className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#2563EB] via-[#20C997] to-[#FF8A24]"
        aria-hidden="true"
      />
      {/* Card Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 pt-1">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2563EB]/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
              Rate Calculator
            </span>
            <span
              data-testid="selected-service-badge"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#101C2C]/15 bg-[#101C2C] px-2.5 py-1 text-[11px] font-semibold text-white"
            >
              <Truck className="h-3 w-3 text-[#20C997]" aria-hidden="true" />
              {selectedServiceLabel}
            </span>
          </div>
          <h2 className="font-display mt-2 text-xl font-extrabold tracking-tight text-[#101C2C] sm:text-2xl">
            Compare Courier Rates
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Enter PIN codes, weight &amp; parcel dimensions to calculate chargeable weight.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleFillSample}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-slate-200 bg-[#F1F5F9] px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-[#2563EB]/40 hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#FF8A24]" aria-hidden="true" />
            Sample
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset calculator form"
            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-slate-200 bg-[#F1F5F9] px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        {/* PIN Codes */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="group min-w-0">
            <label
              htmlFor="pickup-pin"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 transition-colors group-focus-within:text-[#2563EB]"
            >
              <MapPin className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
              Pickup PIN Code
            </label>
            <input
              ref={pickupInputRef}
              id="pickup-pin"
              name="pickupPin"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="e.g. 110001"
              value={form.pickupPin}
              onChange={handlePinChange('pickupPin')}
              aria-invalid={Boolean(errors.pickupPin)}
              aria-describedby={errors.pickupPin ? 'pickup-pin-error' : undefined}
              className={inputBaseClass(Boolean(errors.pickupPin))}
            />
            {errors.pickupPin && (
              <p id="pickup-pin-error" className="mt-1 text-xs font-medium text-red-600">
                {errors.pickupPin}
              </p>
            )}
          </div>

          <div className="group min-w-0">
            <label
              htmlFor="delivery-pin"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 transition-colors group-focus-within:text-[#2563EB]"
            >
              <MapPin
                className="h-3.5 w-3.5 text-slate-500 transition-colors group-focus-within:text-[#2563EB]"
                aria-hidden="true"
              />
              Delivery PIN Code
            </label>
            <input
              id="delivery-pin"
              name="deliveryPin"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="e.g. 400001"
              value={form.deliveryPin}
              onChange={handlePinChange('deliveryPin')}
              aria-invalid={Boolean(errors.deliveryPin)}
              aria-describedby={errors.deliveryPin ? 'delivery-pin-error' : undefined}
              className={inputBaseClass(Boolean(errors.deliveryPin))}
            />
            {errors.deliveryPin && (
              <p id="delivery-pin-error" className="mt-1 text-xs font-medium text-red-600">
                {errors.deliveryPin}
              </p>
            )}
          </div>
        </div>

        {/* Actual Weight + Dimensions */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-3.5">
          <div className="group min-w-0">
            <label
              htmlFor="actual-weight"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 transition-colors group-focus-within:text-[#2563EB]"
            >
              <Scale className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
              Weight (kg)
            </label>
            <input
              id="actual-weight"
              name="weightKg"
              type="number"
              step="0.1"
              min="0.05"
              placeholder="1.2"
              value={form.weightKg}
              onChange={handleNumericChange('weightKg')}
              aria-invalid={Boolean(errors.weightKg)}
              aria-describedby={errors.weightKg ? 'actual-weight-error' : undefined}
              className={inputBaseClass(Boolean(errors.weightKg))}
            />
            {errors.weightKg && (
              <p id="actual-weight-error" className="mt-1 text-xs font-medium text-red-600">
                {errors.weightKg}
              </p>
            )}
          </div>

          <div className="group min-w-0">
            <label
              htmlFor="length-cm"
              className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-700 transition-colors group-focus-within:text-[#2563EB]"
            >
              <Ruler
                className="h-3.5 w-3.5 text-slate-500 transition-colors group-focus-within:text-[#2563EB]"
                aria-hidden="true"
              />
              Length (cm)
            </label>
            <input
              id="length-cm"
              name="lengthCm"
              type="number"
              step="0.5"
              min="1"
              placeholder="28"
              value={form.lengthCm}
              onChange={handleNumericChange('lengthCm')}
              aria-invalid={Boolean(errors.lengthCm)}
              aria-describedby={errors.lengthCm ? 'length-cm-error' : undefined}
              className={inputBaseClass(Boolean(errors.lengthCm))}
            />
            {errors.lengthCm && (
              <p id="length-cm-error" className="mt-1 text-xs font-medium text-red-600">
                {errors.lengthCm}
              </p>
            )}
          </div>

          <div className="group min-w-0">
            <label
              htmlFor="width-cm"
              className="mb-1.5 block text-xs font-semibold text-slate-700 transition-colors group-focus-within:text-[#2563EB]"
            >
              Width (cm)
            </label>
            <input
              id="width-cm"
              name="widthCm"
              type="number"
              step="0.5"
              min="1"
              placeholder="22"
              value={form.widthCm}
              onChange={handleNumericChange('widthCm')}
              aria-invalid={Boolean(errors.widthCm)}
              aria-describedby={errors.widthCm ? 'width-cm-error' : undefined}
              className={inputBaseClass(Boolean(errors.widthCm))}
            />
            {errors.widthCm && (
              <p id="width-cm-error" className="mt-1 text-xs font-medium text-red-600">
                {errors.widthCm}
              </p>
            )}
          </div>

          <div className="group min-w-0">
            <label
              htmlFor="height-cm"
              className="mb-1.5 block text-xs font-semibold text-slate-700 transition-colors group-focus-within:text-[#2563EB]"
            >
              Height (cm)
            </label>
            <input
              id="height-cm"
              name="heightCm"
              type="number"
              step="0.5"
              min="1"
              placeholder="15"
              value={form.heightCm}
              onChange={handleNumericChange('heightCm')}
              aria-invalid={Boolean(errors.heightCm)}
              aria-describedby={errors.heightCm ? 'height-cm-error' : undefined}
              className={inputBaseClass(Boolean(errors.heightCm))}
            />
            {errors.heightCm && (
              <p id="height-cm-error" className="mt-1 text-xs font-medium text-red-600">
                {errors.heightCm}
              </p>
            )}
          </div>
        </div>

        {/* Shipping Preference */}
        <div className="group min-w-0">
          <label
            htmlFor="shipping-preference"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 transition-colors group-focus-within:text-[#2563EB]"
          >
            <Truck className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
            Shipping Preference
          </label>
          <select
            id="shipping-preference"
            name="shippingPreference"
            value={form.shippingPreference}
            onChange={handleShippingPreferenceChange}
            aria-invalid={Boolean(errors.shippingPreference)}
            className={`${inputBaseClass(Boolean(errors.shippingPreference))} cursor-pointer`}
          >
            {SHIPPING_PREFERENCE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
          {errors.shippingPreference && (
            <p className="mt-1 text-xs font-medium text-red-600">
              {errors.shippingPreference}
            </p>
          )}
        </div>

        {/* Payment Mode */}
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-slate-700">
            Payment Mode
          </span>
          <div
            role="radiogroup"
            aria-label="Payment Mode"
            className="grid grid-cols-1 gap-2 rounded-2xl bg-[#F1F5F9] p-1.5 sm:grid-cols-2"
          >
            <button
              type="button"
              role="radio"
              aria-checked={form.paymentMode === PAYMENT_MODES.PREPAID}
              onClick={() => handlePaymentModeChange(PAYMENT_MODES.PREPAID)}
              className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] sm:text-sm cursor-pointer ${
                form.paymentMode === PAYMENT_MODES.PREPAID
                  ? 'bg-[#101C2C] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-white/80 hover:text-[#101C2C]'
              }`}
            >
              <CreditCard className="h-4 w-4 shrink-0" aria-hidden="true" />
              Prepaid
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={form.paymentMode === PAYMENT_MODES.COD}
              onClick={() => handlePaymentModeChange(PAYMENT_MODES.COD)}
              className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] sm:text-sm cursor-pointer ${
                form.paymentMode === PAYMENT_MODES.COD
                  ? 'bg-[#101C2C] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-white/80 hover:text-[#101C2C]'
              }`}
            >
              <Banknote className="h-4 w-4 shrink-0" aria-hidden="true" />
              Cash on Delivery (COD)
            </button>
          </div>
          {errors.paymentMode && (
            <p className="mt-1 text-xs font-medium text-red-600">{errors.paymentMode}</p>
          )}
        </div>

        {/* Live Volumetric & Chargeable Weight Strip */}
        <div className="rounded-2xl border border-slate-200 bg-[#F1F5F9] p-3.5">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <div className="min-w-0 rounded-xl border border-slate-200/80 bg-white p-2.5">
              <span className="block text-[11px] font-medium text-slate-500">
                Actual Weight
              </span>
              <span className="font-display text-sm font-bold text-[#101C2C] sm:text-base">
                {Number(form.weightKg) > 0 ? `${Number(form.weightKg).toFixed(2)} kg` : '—'}
              </span>
            </div>
            <div className="min-w-0 rounded-xl border border-slate-200/80 bg-white p-2.5">
              <span className="block text-[11px] font-medium text-slate-500">
                Volumetric (÷ {DEFAULT_VOLUMETRIC_DIVISOR})
              </span>
              <span className="font-display text-sm font-bold text-[#101C2C] sm:text-base">
                {liveVolumetricWeight > 0 ? `${liveVolumetricWeight.toFixed(2)} kg` : '—'}
              </span>
            </div>
            <div className="col-span-2 min-w-0 rounded-xl border border-[#2563EB]/30 bg-[#2563EB]/5 p-2.5 sm:col-span-1">
              <span className="block text-[11px] font-semibold text-[#101C2C]">
                Chargeable Weight
              </span>
              <span className="font-display text-sm font-extrabold text-[#2563EB] sm:text-base">
                {liveChargeableWeight > 0 ? `${liveChargeableWeight.toFixed(2)} kg` : '—'}
              </span>
            </div>
          </div>

          <div className="mt-2.5 flex items-start justify-between gap-2 border-t border-slate-200 pt-2">
            <p className="min-w-0 text-[11px] leading-relaxed text-slate-600">
              Formula: (L × W × H) / {DEFAULT_VOLUMETRIC_DIVISOR}. Charged on whichever is higher.
            </p>
            <button
              type="button"
              onClick={() => setShowRuleInfo((prev) => !prev)}
              aria-expanded={showRuleInfo}
              className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#2563EB] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded cursor-pointer"
            >
              <Info className="h-3.5 w-3.5" aria-hidden="true" />
              {showRuleInfo ? 'Hide note' : 'Weight rules'}
            </button>
          </div>

          {showRuleInfo && (
            <p className="mt-2 rounded-xl border border-slate-200 bg-white p-2.5 text-[11px] leading-relaxed text-slate-600">
              {WEIGHT_RULE_DISCLAIMER}
            </p>
          )}
        </div>

        {rateLimitState?.active ? (
          <div
            data-testid="rate-limit-alert"
            className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-xs font-medium text-amber-950"
          >
            <div
              role="alert"
              aria-live="polite"
              data-testid="rate-limit-announcement"
              className="sr-only"
            >
              {buildRateLimitAnnouncement(rateLimitState, submitError)}
            </div>
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#FF8A24]" aria-hidden="true" />
            <div className="min-w-0 space-y-1" aria-hidden="true">
              <p className="font-semibold text-[#101C2C]">
                Comparison request limit reached
              </p>
              <p aria-live="off" data-testid="rate-limit-countdown">
                {rateLimitState.remainingSeconds > 0
                  ? `You have reached the live comparison request limit${
                      rateLimitState.limit
                        ? ` (${rateLimitState.limit} requests per window)`
                        : ''
                    }. Please wait ${rateLimitState.remainingSeconds} ${
                      rateLimitState.remainingSeconds === 1 ? 'second' : 'seconds'
                    } before trying again.`
                  : rateLimitState.retryAfterSeconds !== null
                    ? 'The wait period has ended. You can retry your rate comparison now.'
                    : submitError}
              </p>
            </div>
          </div>
        ) : submitError ? (
          <div
            role="alert"
            data-testid="submit-error-alert"
            className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        ) : null}

        {/* Primary CTA */}
        <button
          type="submit"
          disabled={isSubmitting || rateLimitState?.remainingSeconds > 0}
          aria-label={
            rateLimitState?.remainingSeconds > 0
              ? 'Rate comparison temporarily paused while waiting for rate-limit cooldown'
              : undefined
          }
          className="shipora-btn-primary flex w-full items-center justify-center gap-2 rounded-2xl bg-[#2563EB] px-6 py-3.5 text-sm font-bold tracking-wide text-white shadow-lg shadow-[#2563EB]/30 hover:bg-[#1D4ED8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#101C2C] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-75 cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              COMPARING SHIPPING RATES...
            </>
          ) : rateLimitState?.remainingSeconds > 0 ? (
            <>
              <Clock className="h-4 w-4" aria-hidden="true" />
              RETRY AVAILABLE IN {rateLimitState.remainingSeconds}S
            </>
          ) : rateLimitState?.active && rateLimitState.readyToRetry ? (
            <>
              RETRY COMPARISON
              <ArrowRight className="shipora-btn-arrow h-4 w-4" aria-hidden="true" />
            </>
          ) : (
            <>
              COMPARE SHIPPING RATES
              <ArrowRight className="shipora-btn-arrow h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>
    </div>
  );
}
