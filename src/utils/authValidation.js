/**
 * Validation helpers for Login and Registration forms.
 * Keeps form rules pure and unit-testable outside React components.
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

function getFullNameError(fullName) {
  const trimmedName = String(fullName ?? '').trim();
  if (!trimmedName || trimmedName.length < 2) {
    return 'Enter your full name (at least 2 characters).';
  }
  return '';
}

function getIndianMobileError(phone, requiredMessage = 'Mobile number is required.') {
  const cleanedPhone = String(phone ?? '').replace(/\D/g, '');
  if (!cleanedPhone) {
    return requiredMessage;
  }
  if (!INDIAN_MOBILE_REGEX.test(cleanedPhone)) {
    return 'Enter a valid 10-digit Indian mobile number (starting with 6–9).';
  }
  return '';
}

export function validateLoginForm({ email, password }) {
  const errors = {};
  const trimmedEmail = String(email ?? '').trim();

  if (!trimmedEmail) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (String(password).length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateRegisterForm({
  fullName,
  email,
  mobile,
  password,
  confirmPassword,
}) {
  const errors = {};
  const trimmedEmail = String(email ?? '').trim();

  const fullNameError = getFullNameError(fullName);
  if (fullNameError) {
    errors.fullName = fullNameError;
  }

  if (!trimmedEmail) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address.';
  }

  const mobileError = getIndianMobileError(mobile, 'Mobile number is required.');
  if (mobileError) {
    errors.mobile = mobileError;
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (String(password).length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Confirm your password.';
  } else if (password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateProfileForm({ fullName, phone }) {
  const errors = {};

  const fullNameError = getFullNameError(fullName);
  if (fullNameError) {
    errors.fullName = fullNameError;
  }

  const phoneError = getIndianMobileError(phone, 'Phone number is required.');
  if (phoneError) {
    errors.phone = phoneError;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
