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
  const prevServiceParamRef = useRef(serviceParam);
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
    setShowRuleInfo(false);
    try {
      sessionStorage.removeItem('ratepulse_last_shipment');
    } catch {
      // ignore storage errors
    }
    onResetResults?.();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    const validation = validateShipmentInput(form);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    try {
      const response = await prepareShipmentComparison(form);
      try {
        sessionStorage.setItem(
          'ratepulse_last_shipment',
          JSON.stringify(response.shipment)
        );
      } catch {
        // ignore storage errors
      }
      if (onComparisonReady) {
        onComparisonReady(response.shipment, response.couriers);
      } else {
        navigate(`/compare?service=${response.shipment.shippingPreference}`, {
          state: {
            shipment: response.shipment,
            couriers: response.couriers,
          },
        });
      }
    } catch (err) {
      setSubmitError(
        err?.message || 'Unable to process shipment details. Please try again.'
      );
    } finally {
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
    `w-full rounded-xl border bg-neutral-50/70 px-3.5 py-2.5 text-sm font-medium text-[#0B0B0B] placeholder:text-neutral-400 transition-all duration-150 focus:bg-white focus:outline-none focus:ring-4 ${
      hasError
        ? 'border-red-500 bg-red-50/30 focus:border-red-500 focus:ring-red-500/20'
        : 'border-neutral-200 hover:border-neutral-300 focus:border-[#FF572F] focus:ring-[#FF572F]/15 focus:shadow-sm'
    }`;

  return (
    <div
      id="calculator"
      className="relative w-full rounded-3xl border border-white/20 bg-white p-5 text-[#0B0B0B] shadow-2xl shadow-black/60 sm:p-7"
    >
      {/* Card Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-100 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF572F]/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FF572F]">
              Rate Calculator
            </span>
            <span
              data-testid="selected-service-badge"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#0B0B0B]/15 bg-[#0B0B0B] px-2.5 py-1 text-[11px] font-semibold text-white"
            >
              <Truck className="h-3 w-3 text-[#FF572F]" aria-hidden="true" />
              {selectedServiceLabel}
            </span>
          </div>
          <h2 className="font-display mt-2 text-xl font-extrabold tracking-tight text-[#0B0B0B] sm:text-2xl">
            Compare Courier Rates
          </h2>
          <p className="mt-0.5 text-xs text-neutral-500 sm:text-sm">
            Enter PIN codes, weight &amp; parcel dimensions to calculate chargeable weight.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleFillSample}
            className="inline-flex items-center gap-1 rounded-lg bg-[#F3F3F3] px-2.5 py-1.5 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF572F] cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#FF572F]" aria-hidden="true" />
            Sample
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset calculator form"
            className="inline-flex items-center gap-1 rounded-lg bg-[#F3F3F3] px-2.5 py-1.5 text-xs font-semibold text-neutral-600 transition-colors hover:bg-neutral-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF572F] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        {/* PIN Codes */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="group">
            <label
              htmlFor="pickup-pin"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-neutral-700 transition-colors group-focus-within:text-[#FF572F]"
            >
              <MapPin className="h-3.5 w-3.5 text-[#FF572F]" aria-hidden="true" />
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

          <div className="group">
            <label
              htmlFor="delivery-pin"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-neutral-700 transition-colors group-focus-within:text-[#FF572F]"
            >
              <MapPin
                className="h-3.5 w-3.5 text-neutral-500 transition-colors group-focus-within:text-[#FF572F]"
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
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
          <div className="group">
            <label
              htmlFor="actual-weight"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-neutral-700 transition-colors group-focus-within:text-[#FF572F]"
            >
              <Scale className="h-3.5 w-3.5 text-[#FF572F]" aria-hidden="true" />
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

          <div className="group">
            <label
              htmlFor="length-cm"
              className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-neutral-700 transition-colors group-focus-within:text-[#FF572F]"
            >
              <Ruler
                className="h-3.5 w-3.5 text-neutral-500 transition-colors group-focus-within:text-[#FF572F]"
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

          <div className="group">
            <label
              htmlFor="width-cm"
              className="mb-1.5 block text-xs font-semibold text-neutral-700 transition-colors group-focus-within:text-[#FF572F]"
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

          <div className="group">
            <label
              htmlFor="height-cm"
              className="mb-1.5 block text-xs font-semibold text-neutral-700 transition-colors group-focus-within:text-[#FF572F]"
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
        <div className="group">
          <label
            htmlFor="shipping-preference"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-neutral-700 transition-colors group-focus-within:text-[#FF572F]"
          >
            <Truck className="h-3.5 w-3.5 text-[#FF572F]" aria-hidden="true" />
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
          <span className="mb-1.5 block text-xs font-semibold text-neutral-700">
            Payment Mode
          </span>
          <div
            role="radiogroup"
            aria-label="Payment Mode"
            className="grid grid-cols-1 gap-2 rounded-2xl bg-[#F3F3F3] p-1.5 sm:grid-cols-2"
          >
            <button
              type="button"
              role="radio"
              aria-checked={form.paymentMode === PAYMENT_MODES.PREPAID}
              onClick={() => handlePaymentModeChange(PAYMENT_MODES.PREPAID)}
              className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF572F] sm:text-sm cursor-pointer ${
                form.paymentMode === PAYMENT_MODES.PREPAID
                  ? 'bg-[#0B0B0B] text-white shadow-sm'
                  : 'text-neutral-600 hover:bg-white/60 hover:text-[#0B0B0B]'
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
              className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF572F] sm:text-sm cursor-pointer ${
                form.paymentMode === PAYMENT_MODES.COD
                  ? 'bg-[#0B0B0B] text-white shadow-sm'
                  : 'text-neutral-600 hover:bg-white/60 hover:text-[#0B0B0B]'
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
        <div className="rounded-2xl border border-neutral-200 bg-[#F3F3F3]/80 p-3.5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div>
              <span className="block text-[11px] font-medium text-neutral-500">
                Actual Weight
              </span>
              <span className="font-display text-sm font-bold text-[#0B0B0B] sm:text-base">
                {Number(form.weightKg) > 0 ? `${Number(form.weightKg).toFixed(2)} kg` : '—'}
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-medium text-neutral-500">
                Volumetric (÷ {DEFAULT_VOLUMETRIC_DIVISOR})
              </span>
              <span className="font-display text-sm font-bold text-[#0B0B0B] sm:text-base">
                {liveVolumetricWeight > 0 ? `${liveVolumetricWeight.toFixed(2)} kg` : '—'}
              </span>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <span className="block text-[11px] font-medium text-neutral-500">
                Chargeable Weight
              </span>
              <span className="font-display text-sm font-extrabold text-[#FF572F] sm:text-base">
                {liveChargeableWeight > 0 ? `${liveChargeableWeight.toFixed(2)} kg` : '—'}
              </span>
            </div>
          </div>

          <div className="mt-2.5 flex items-start justify-between gap-2 border-t border-neutral-200/80 pt-2">
            <p className="text-[11px] leading-relaxed text-neutral-600">
              Formula: (L × W × H) / {DEFAULT_VOLUMETRIC_DIVISOR}. Charged on whichever is higher.
            </p>
            <button
              type="button"
              onClick={() => setShowRuleInfo((prev) => !prev)}
              aria-expanded={showRuleInfo}
              className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#FF572F] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF572F] rounded cursor-pointer"
            >
              <Info className="h-3.5 w-3.5" aria-hidden="true" />
              {showRuleInfo ? 'Hide note' : 'Weight rules'}
            </button>
          </div>

          {showRuleInfo && (
            <p className="mt-2 rounded-xl border border-neutral-200 bg-white p-2.5 text-[11px] leading-relaxed text-neutral-600">
              {WEIGHT_RULE_DISCLAIMER}
            </p>
          )}
        </div>

        {submitError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {submitError}
          </div>
        )}

        {/* Primary CTA */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FF572F] px-6 py-3.5 text-sm font-bold tracking-wide text-white shadow-lg shadow-[#FF572F]/30 transition-all hover:bg-[#E54822] hover:shadow-[#FF572F]/45 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B0B0B] disabled:cursor-not-allowed disabled:opacity-75 cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              COMPARING SHIPPING RATES...
            </>
          ) : (
            <>
              COMPARE SHIPPING RATES
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>
    </div>
  );
}
