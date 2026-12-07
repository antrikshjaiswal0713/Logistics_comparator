/**
 * Validation helpers for Login and Registration forms.
 * Keeps form rules pure and unit-testable outside React components.
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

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
  const trimmedName = String(fullName ?? '').trim();
  const trimmedEmail = String(email ?? '').trim();
  const cleanedMobile = String(mobile ?? '').replace(/\D/g, '');

  if (!trimmedName || trimmedName.length < 2) {
    errors.fullName = 'Enter your full name (at least 2 characters).';
  }

  if (!trimmedEmail) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!cleanedMobile) {
    errors.mobile = 'Mobile number is required.';
  } else if (!INDIAN_MOBILE_REGEX.test(cleanedMobile)) {
    errors.mobile = 'Enter a valid 10-digit Indian mobile number (starting with 6–9).';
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
