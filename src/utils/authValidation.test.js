import { describe, it, expect } from 'vitest';
import { validateLoginForm, validateRegisterForm } from './authValidation';

describe('authValidation', () => {
  it('validates login email and password', () => {
    expect(
      validateLoginForm({ email: 'seller@ratepulse.in', password: 'secret12' }).isValid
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
});
