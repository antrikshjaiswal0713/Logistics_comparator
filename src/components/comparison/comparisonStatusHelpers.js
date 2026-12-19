import { DEMO_COURIER_RECORDS, DEMONSTRATION_NOTICE } from '../../data/demoCourierData';
import {
  PAYMENT_MODES,
  SHIPPING_PREFERENCES,
  resolveServiceParam,
} from '../../config/shippingRules';

const MAX_SAFE_WARNING_LENGTH = 160;
const UNSAFE_PROVIDER_TEXT_PATTERNS = [
  /\beyJ[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_.-]{6,}/,
  /\b(?:sb_secret|sbp|sk|pk|rk|ak|ghp|gho|xox[baprs]|AIza)[_-]?[A-Za-z0-9_-]{8,}\b/i,
  /(?:^|\s)[A-Za-z0-9+/_=-]{32,}(?:\s|$)/,
  /\b(?:bearer|basic)\s+[A-Za-z0-9._~+/=-]+/i,
  /https?:\/\/[^\s]+/i,
  /[?&][a-z0-9_.-]+=/i,
  /\b(?:token|api[_-]?key|apikey|secret|password|passwd|pwd|pgpassword|auth(?:orization)?|cookie|session|sig(?:nature)?|hmac|credential|client[_-]?(?:id|secret)|account[_-]?(?:id|no|number)|acct[_-]?id|merchant[_-]?id|service_role|sql|postgres|relation|schema)\b/i,
  /\bat\s+[\w.$<>]+\s*\(/,
  /\b(?:Error|TypeError|SyntaxError|ReferenceError):/,
  /(?:file:\/\/\/|[A-Za-z]:\\|\/(?:usr|home|var|etc|app|srv)\/)/,
  /[{}<>`\r\n]/,
];

const KNOWN_PROVIDER_STATUSES = new Set([
  'ok',
  'empty',
  'unsupported',
  'timeout',
  'auth_error',
  'rate_limited',
  'upstream_error',
  'malformed_response',
]);

const LIVE_FAILURE_CODES = new Set([
  'RATE_LIMIT_EXCEEDED',
  'RATE_LIMITED',
  'RATE_LIMIT_UNAVAILABLE',
  'NO_LIVE_QUOTES_RETURNED',
  'PROVIDER_TIMEOUT',
  'UNSUPPORTED_SHIPMENT',
  'NO_SERVICEABLE_QUOTES',
]);

export function sanitizeProviderWarningText(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > MAX_SAFE_WARNING_LENGTH) return '';
  if (UNSAFE_PROVIDER_TEXT_PATTERNS.some((pattern) => pattern.test(trimmed))) {
    return '';
  }
  return trimmed;
}

export function sanitizeProviderWarnings(warnings) {
  if (!Array.isArray(warnings)) return [];
  const seen = new Set();
  const safe = [];
  for (const entry of warnings) {
    const cleaned = sanitizeProviderWarningText(entry);
    if (cleaned && !seen.has(cleaned)) {
      seen.add(cleaned);
      safe.push(cleaned);
    }
  }
  return safe;
}

export function sanitizeProviderStatuses(statuses) {
  if (!Array.isArray(statuses)) return [];
  const safe = [];
  for (const item of statuses) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const status =
      typeof item.status === 'string' && KNOWN_PROVIDER_STATUSES.has(item.status)
        ? item.status
        : 'upstream_error';
    const displayName =
      sanitizeProviderWarningText(item.displayName) ||
      sanitizeProviderWarningText(item.providerId) ||
      'Courier Provider';
    const message = sanitizeProviderWarningText(item.message);
    safe.push({
      providerId: sanitizeProviderWarningText(item.providerId) || 'provider',
      displayName,
      status,
      quoteCount:
        typeof item.quoteCount === 'number' &&
        Number.isFinite(item.quoteCount) &&
        item.quoteCount >= 0
          ? item.quoteCount
          : 0,
      ...(typeof item.code === 'string' && /^[A-Z0-9_]{2,48}$/.test(item.code)
        ? { code: item.code }
        : {}),
      ...(message ? { message } : {}),
    });
  }
  return safe;
}

/**
 * Determine whether the active comparison represents verified live courier quotes.
 * Inspects the unfiltered source records and trusted live-response metadata rather
 * than filtered results, and never trusts saved historical snapshots or forged flags.
 */
export function hasVerifiedLiveQuotes({
  hasActiveShipment = true,
  liveStatus = null,
  courierRecords = [],
  savedCourierResults = null,
}) {
  if (!hasActiveShipment) {
    return false;
  }

  // Reopened historical snapshots must always remain non-live
  if (Array.isArray(savedCourierResults) && savedCourierResults.length > 0) {
    return false;
  }

  const hasVerifiedLiveEnvelope = Boolean(
    liveStatus &&
      liveStatus.attempted === true &&
      liveStatus.available === true &&
      liveStatus.statusCode === 200 &&
      liveStatus.code === 'OK'
  );

  if (!hasVerifiedLiveEnvelope) {
    return false;
  }

  return (
    Array.isArray(courierRecords) &&
    courierRecords.length > 0 &&
    courierRecords.every(
      (record) =>
        record &&
        typeof record === 'object' &&
        record.isDemonstration === false &&
        record.source === 'live'
    )
  );
}

/**
 * Resolve the comparison status banner configuration for ComparePage.
 */
export function resolveComparisonStatusBanner({ liveStatus = null, isVerifiedLive = false }) {
  if (isVerifiedLive) {
    return {
      showDemonstrationBanner: false,
      variant: 'live',
      badge: null,
      title: null,
      message: null,
      notice: '',
    };
  }

  if (liveStatus?.code === 'RATE_LIMIT_UNAVAILABLE') {
    return {
      showDemonstrationBanner: false,
      variant: 'error',
      badge: 'Rate Check Unavailable',
      title: 'Live rate-limit verification is temporarily unavailable',
      message:
        'Live courier rates could not be checked right now because rate-limit verification is temporarily unavailable. Your shipment details were preserved so you can try again shortly.',
      notice: '',
    };
  }

  if (
    liveStatus?.code === 'RATE_LIMIT_EXCEEDED' ||
    liveStatus?.code === 'RATE_LIMITED' ||
    liveStatus?.statusCode === 429
  ) {
    const retrySec =
      Number.isInteger(liveStatus?.retryAfterSeconds) && liveStatus.retryAfterSeconds > 0
        ? liveStatus.retryAfterSeconds
        : null;
    return {
      showDemonstrationBanner: false,
      variant: 'error',
      badge: 'Rate Limit Reached',
      title: 'Too many live comparison requests',
      message: retrySec
        ? `You have reached the live comparison request limit. Please wait ${retrySec} ${retrySec === 1 ? 'second' : 'seconds'} before trying again.`
        : 'You have reached the live comparison request limit. Please wait a moment before trying again.',
      notice: '',
    };
  }

  if (
    liveStatus?.code === 'LIVE_PROVIDER_NOT_CONFIGURED' ||
    (liveStatus?.statusCode === 503 && !liveStatus?.code)
  ) {
    return {
      showDemonstrationBanner: true,
      variant: 'info',
      badge: 'Demonstration Estimates',
      title: 'Live courier providers are not connected yet',
      message:
        'Live courier providers are not connected yet. The shipping rates and delivery estimates shown below are demonstration estimates for illustration only and are not actual courier offers.',
      notice: DEMONSTRATION_NOTICE,
    };
  }

  if (liveStatus?.code === 'GUEST_SESSION') {
    return {
      showDemonstrationBanner: true,
      variant: 'demo',
      badge: 'Guest Demonstration Mode',
      title: 'Viewing demonstration courier estimates',
      message:
        'You are viewing demonstration estimates as a guest. No authenticated live rate check or courier provider connection is active.',
      notice: DEMONSTRATION_NOTICE,
    };
  }

  if (liveStatus?.code === 'SUPABASE_UNCONFIGURED') {
    return {
      showDemonstrationBanner: true,
      variant: 'demo',
      badge: 'Demonstration Mode',
      title: 'Viewing demonstration courier estimates',
      message:
        'Authentication and live courier provider connections are not configured in this environment. The prices shown below are demonstration estimates only.',
      notice: DEMONSTRATION_NOTICE,
    };
  }

  return {
    showDemonstrationBanner: true,
    variant: 'default',
    badge: null,
    title: null,
    message: null,
    notice: DEMONSTRATION_NOTICE,
  };
}

/**
 * Resolve partial-provider-failure / incomplete-coverage warning banner state
 * for verified live comparisons. Never marks historical or demo results as partial live.
 */
export function resolvePartialFailureBanner({ liveStatus = null, isVerifiedLive = false }) {
  if (!isVerifiedLive) {
    return {
      showPartialBanner: false,
      isPartialLive: false,
      badge: null,
      title: null,
      message: null,
      warnings: [],
    };
  }

  const statuses = sanitizeProviderStatuses(liveStatus?.providerStatuses);
  const warnings = sanitizeProviderWarnings(liveStatus?.providerWarnings);
  const hasFailedProviderStatus = statuses.some(
    (entry) => entry.status !== 'ok' && entry.status !== 'unsupported' && entry.status !== 'empty'
  );
  const hasIncompleteProviderStatus = statuses.some((entry) => entry.status !== 'ok');
  const hasPartialFailure = Boolean(liveStatus?.partialFailure) || hasFailedProviderStatus;
  const isPartialLive = hasPartialFailure || hasIncompleteProviderStatus || warnings.length > 0;

  if (!isPartialLive) {
    return {
      showPartialBanner: false,
      isPartialLive: false,
      badge: null,
      title: null,
      message: null,
      warnings: [],
    };
  }

  return {
    showPartialBanner: true,
    isPartialLive: true,
    badge: 'Partial Provider Coverage',
    title: hasPartialFailure
      ? 'Some courier providers could not return results'
      : 'Not all courier providers returned quotes',
    message: hasPartialFailure
      ? 'Showing valid live quotes from the providers that responded. One or more courier providers were unavailable, so this is not a complete comparison.'
      : 'Showing valid live quotes from available providers. One or more configured courier providers did not return rates for this shipment.',
    warnings,
  };
}

/**
 * Resolve explicit failure state when a backend live comparison returned zero quotes.
 */
export function resolveZeroQuoteFailureState({ liveStatus = null, hasActiveShipment = true }) {
  if (!hasActiveShipment || !liveStatus) return null;

  const code = typeof liveStatus.code === 'string' ? liveStatus.code : '';
  const isFailure = LIVE_FAILURE_CODES.has(code) || liveStatus.partialFailure === true;
  if (!isFailure) return null;

  const warnings = sanitizeProviderWarnings(liveStatus.providerWarnings);

  if (code === 'RATE_LIMIT_UNAVAILABLE') {
    return {
      code,
      title: 'Rate-Limit Check Temporarily Unavailable',
      message:
        'Live rate-limit verification is temporarily unavailable. Your shipment details were preserved so you can try again shortly.',
      warnings: [],
    };
  }

  if (code === 'RATE_LIMIT_EXCEEDED' || code === 'RATE_LIMITED') {
    const retrySec =
      Number.isInteger(liveStatus?.retryAfterSeconds) && liveStatus.retryAfterSeconds > 0
        ? liveStatus.retryAfterSeconds
        : null;
    return {
      code,
      title: 'Comparison Request Limit Reached',
      message: retrySec
        ? `Please wait ${retrySec} ${retrySec === 1 ? 'second' : 'seconds'} before requesting live quotes again.`
        : 'Please wait a moment before requesting live quotes again.',
      warnings: [],
    };
  }

  if (code === 'PROVIDER_TIMEOUT') {
    return {
      code,
      title: 'Courier Providers Timed Out',
      message:
        'Configured courier providers timed out before returning live quotes. Please try again in a moment.',
      warnings,
    };
  }

  if (code === 'UNSUPPORTED_SHIPMENT' || code === 'NO_SERVICEABLE_QUOTES') {
    return {
      code,
      title: 'No Live Courier Options Available for This Shipment',
      message:
        'Configured courier providers could not service this route, weight, or payment mode.',
      warnings,
    };
  }

  return {
    code: code || 'NO_LIVE_QUOTES_RETURNED',
    title: 'Unable to Retrieve Live Courier Quotes',
    message:
      'All configured courier providers failed to return quotes for this shipment. Please check your shipment details or try again shortly.',
    warnings,
  };
}

/**
 * Build updated navigation state when switching to All Domestic Options without
 * discarding active liveStatus or courier records.
 */
export function buildShowAllDomesticNavigationState(currentState, updatedShipment) {
  if (!currentState || typeof currentState !== 'object') {
    return null;
  }
  const { savedCourierResults: _droppedSaved, ...rest } = currentState;
  return {
    ...rest,
    shipment: updatedShipment,
  };
}

function resolveRestoredStoredShipment(stored, rawServiceParam) {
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
}

export function resolveInitialCourierRecords(state) {
  if (state?.couriers !== undefined) {
    return Array.isArray(state.couriers) ? state.couriers : [];
  }
  const code = typeof state?.liveStatus?.code === 'string' ? state.liveStatus.code : '';
  if (LIVE_FAILURE_CODES.has(code)) {
    return [];
  }
  return DEMO_COURIER_RECORDS;
}

/**
 * Synchronize ComparePage state cleanly on genuinely new navigations without leaking
 * stale liveStatus or unrelated previous courier records across transitions.
 */
export function resolveLocationNavigationUpdate(
  state,
  { rawServiceParam = null, readStoredShipmentFn = () => null } = {}
) {
  if (state?.openCalculator) {
    return {
      activeShipment: null,
      savedCourierResults: null,
      courierRecords: DEMO_COURIER_RECORDS,
      liveStatus: null,
      isEditing: false,
      resetFilters: true,
    };
  }

  if (Array.isArray(state?.savedCourierResults) && state.savedCourierResults.length > 0) {
    return {
      activeShipment: state.shipment || null,
      savedCourierResults: state.savedCourierResults,
      courierRecords: DEMO_COURIER_RECORDS,
      liveStatus: null,
      isEditing: false,
      resetFilters: true,
    };
  }

  if (state?.shipment) {
    return {
      activeShipment: state.shipment,
      savedCourierResults: null,
      courierRecords: resolveInitialCourierRecords(state),
      liveStatus: state.liveStatus ?? null,
      isEditing: false,
      resetFilters: true,
    };
  }

  const stored = readStoredShipmentFn();
  return {
    activeShipment: resolveRestoredStoredShipment(stored, rawServiceParam),
    savedCourierResults: null,
    courierRecords: DEMO_COURIER_RECORDS,
    liveStatus: null,
    isEditing: false,
    resetFilters: true,
  };
}
