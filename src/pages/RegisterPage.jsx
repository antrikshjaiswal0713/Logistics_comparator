import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Info,
  AlertCircle,
} from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import BrandLogo from '../components/layout/BrandLogo';
import { validateRegisterForm } from '../utils/authValidation';
import { supabaseConfig } from '../services/supabaseClient';

export default function RegisterPage() {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const handleChange = (field) => (e) => {
    let val = e.target.value;
    if (field === 'mobile') {
      val = val.replace(/\D/g, '').slice(0, 10);
    }
    setForm((prev) => ({ ...prev, [field]: val }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    setStatusMessage('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setStatusMessage('');

    const validation = validateRegisterForm(form);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    if (!supabaseConfig.isConfigured) {
      setStatusMessage(
        'Registration is not yet connected. Configure Supabase environment keys (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY) to enable account creation.'
      );
      return;
    }

    setStatusMessage(
      'Supabase environment variables are present, and account signup will be wired to the backend authentication service.'
    );
  };

  const inputClass = (hasError) =>
    `w-full rounded-xl border bg-neutral-50/80 py-2.5 pl-10 pr-10 text-sm font-medium text-[#0B0B0B] placeholder:text-neutral-400 transition-all focus:bg-white focus:outline-none focus:ring-4 ${
      hasError
        ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
        : 'border-neutral-200 hover:border-neutral-300 focus:border-[#FF572F] focus:ring-[#FF572F]/15'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0B0B] text-white">
      <Navbar />

      <main className="flex flex-1 items-center justify-center px-4 pt-28 pb-16 sm:px-6">
        <div className="w-full max-w-md rounded-3xl border border-white/15 bg-white p-6 text-[#0B0B0B] shadow-2xl shadow-black/60 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <Link to="/" aria-label="RatePulse Home">
              <BrandLogo dark />
            </Link>
            <h1 className="font-display mt-5 text-2xl font-extrabold tracking-tight text-[#0B0B0B]">
              Create Your Account
            </h1>
            <p className="mt-1.5 text-sm text-neutral-500">
              Set up a RatePulse seller profile for upcoming saved rate comparisons.
            </p>
          </div>

          {!supabaseConfig.isConfigured && (
            <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-neutral-200 bg-[#F3F3F3] p-3.5 text-xs leading-relaxed text-neutral-700">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#FF572F]" aria-hidden="true" />
              <span>
                Account creation is prepared for Supabase Auth and is not yet connected.
                All form validations below are active.
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {/* Full Name */}
            <div>
              <label
                htmlFor="reg-fullname"
                className="mb-1.5 block text-xs font-semibold text-neutral-700"
              >
                Full Name
              </label>
              <div className="relative">
                <User
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
                  aria-hidden="true"
                />
                <input
                  id="reg-fullname"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  placeholder="Aarav Sharma"
                  value={form.fullName}
                  onChange={handleChange('fullName')}
                  aria-invalid={Boolean(errors.fullName)}
                  aria-describedby={errors.fullName ? 'reg-fullname-error' : undefined}
                  className={inputClass(Boolean(errors.fullName))}
                />
              </div>
              {errors.fullName && (
                <p id="reg-fullname-error" className="mt-1 text-xs font-medium text-red-600">
                  {errors.fullName}
                </p>
              )}
            </div>

            {/* Email Address */}
            <div>
              <label
                htmlFor="reg-email"
                className="mb-1.5 block text-xs font-semibold text-neutral-700"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
                  aria-hidden="true"
                />
                <input
                  id="reg-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@business.in"
                  value={form.email}
                  onChange={handleChange('email')}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'reg-email-error' : undefined}
                  className={inputClass(Boolean(errors.email))}
                />
              </div>
              {errors.email && (
                <p id="reg-email-error" className="mt-1 text-xs font-medium text-red-600">
                  {errors.email}
                </p>
              )}
            </div>

            {/* Mobile Number */}
            <div>
              <label
                htmlFor="reg-mobile"
                className="mb-1.5 block text-xs font-semibold text-neutral-700"
              >
                Mobile Number
              </label>
              <div className="relative">
                <Phone
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
                  aria-hidden="true"
                />
                <input
                  id="reg-mobile"
                  name="mobile"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="9876543210"
                  value={form.mobile}
                  onChange={handleChange('mobile')}
                  aria-invalid={Boolean(errors.mobile)}
                  aria-describedby={errors.mobile ? 'reg-mobile-error' : undefined}
                  className={inputClass(Boolean(errors.mobile))}
                />
              </div>
              {errors.mobile && (
                <p id="reg-mobile-error" className="mt-1 text-xs font-medium text-red-600">
                  {errors.mobile}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="reg-password"
                className="mb-1.5 block text-xs font-semibold text-neutral-700"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
                  aria-hidden="true"
                />
                <input
                  id="reg-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Minimum 8 characters"
                  value={form.password}
                  onChange={handleChange('password')}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'reg-password-error' : undefined}
                  className={inputClass(Boolean(errors.password))}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-neutral-500 transition-colors hover:text-[#0B0B0B] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p id="reg-password-error" className="mt-1 text-xs font-medium text-red-600">
                  {errors.password}
                </p>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label
                htmlFor="reg-confirm-password"
                className="mb-1.5 block text-xs font-semibold text-neutral-700"
              >
                Confirm Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
                  aria-hidden="true"
                />
                <input
                  id="reg-confirm-password"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={form.confirmPassword}
                  onChange={handleChange('confirmPassword')}
                  aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={
                    errors.confirmPassword ? 'reg-confirm-error' : undefined
                  }
                  className={inputClass(Boolean(errors.confirmPassword))}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-neutral-500 transition-colors hover:text-[#0B0B0B] cursor-pointer"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.confirmPassword && (
                <p id="reg-confirm-error" className="mt-1 text-xs font-medium text-red-600">
                  {errors.confirmPassword}
                </p>
              )}
            </div>

            {statusMessage && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-medium leading-relaxed text-amber-900"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
                  aria-hidden="true"
                />
                <span>{statusMessage}</span>
              </div>
            )}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FF572F] px-6 py-3.5 text-sm font-bold tracking-wide text-white shadow-lg shadow-[#FF572F]/25 transition-all hover:bg-[#E54822] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B0B0B] cursor-pointer"
            >
              Create Account
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          <p className="mt-6 border-t border-neutral-100 pt-5 text-center text-sm text-neutral-600">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-[#FF572F] hover:underline">
              Login
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
