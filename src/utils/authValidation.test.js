import { describe, it, expect } from 'vitest';
import { validateLoginForm, validateRegisterForm, validateProfileForm } from './authValidation';

describe('authValidation', () => {
  it('validates login email and password', () => {
    expect(
      validateLoginForm({ email: 'seller@shipora.in', password: 'secret12' }).isValid
    ).toBe(true);

    const bad = validateLoginForm({ email: 'bad-email', password: '123' });
    expect(bad.isValid).toBe(false);
    expect(bad.errors.email).toBeTruthy();
    expect(bad.errors.password).toBeTruthy();
  });

  it('validates registration fields including Indian mobile and matching passwords', () => {
    const valid = validateRegisterForm({
      fullName: 'Aarav Sharma',
      email: 'aarav@store.in',
      mobile: '9876543210',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    expect(valid.isValid).toBe(true);

    const invalid = validateRegisterForm({
      fullName: 'A',
      email: 'wrong',
      mobile: '12345',
      password: 'short',
      confirmPassword: 'mismatch',
    });
    expect(invalid.isValid).toBe(false);
    expect(invalid.errors.fullName).toBeTruthy();
    expect(invalid.errors.email).toBeTruthy();
    expect(invalid.errors.mobile).toBeTruthy();
    expect(invalid.errors.password).toBeTruthy();
    expect(invalid.errors.confirmPassword).toBeTruthy();
  });

  it('validates editable profile fields (fullName >= 2 chars and Indian 10-digit mobile)', () => {
    expect(validateProfileForm({ fullName: '  Priya Nair  ', phone: '6789012345' })).toEqual({
      isValid: true,
      errors: {},
    });
    expect(validateProfileForm({ fullName: 'Vikram', phone: '9876543210' }).isValid).toBe(true);

    const shortName = validateProfileForm({ fullName: ' A ', phone: '9876543210' });
    expect(shortName.isValid).toBe(false);
    expect(shortName.errors.fullName).toBeTruthy();
    expect(shortName.errors.phone).toBeUndefined();

    const invalidStart = validateProfileForm({ fullName: 'Aarav', phone: '5876543210' });
    expect(invalidStart.isValid).toBe(false);
    expect(invalidStart.errors.phone).toContain('starting with 6–9');

    const emptyBoth = validateProfileForm({ fullName: '', phone: '' });
    expect(emptyBoth.isValid).toBe(false);
    expect(emptyBoth.errors.fullName).toBeTruthy();
    expect(emptyBoth.errors.phone).toBeTruthy();
  });
});
