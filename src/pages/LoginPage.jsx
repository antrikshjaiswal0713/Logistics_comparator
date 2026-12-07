import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  ArrowRight,
  Info,
  AlertCircle,
} from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import BrandLogo from '../components/layout/BrandLogo';
import { validateLoginForm } from '../utils/authValidation';
import { supabaseConfig } from '../services/supabaseClient';

export default function LoginPage() {
  const [form, setForm] = useState({
    email: '',
    password: '',
    rememberMe: false,
  });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotNote, setShowForgotNote] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const handleChange = (field) => (e) => {
    const value = field === 'rememberMe' ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    setStatusMessage('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setStatusMessage('');

    const validation = validateLoginForm(form);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    if (!supabaseConfig.isConfigured) {
      setStatusMessage(
        'Authentication is not yet connected. Configure Supabase environment keys (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY) to enable live login.'
      );
      return;
    }

    setStatusMessage(
      'Supabase environment variables are present, and full sign-in handling will be connected in the backend auth module.'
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
              Welcome Back
            </h1>
            <p className="mt-1.5 text-sm text-neutral-500">
              Sign in to access saved shipment quotes and rate comparisons.
            </p>
          </div>

          {!supabaseConfig.isConfigured && (
            <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-neutral-200 bg-[#F3F3F3] p-3.5 text-xs leading-relaxed text-neutral-700">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#FF572F]" aria-hidden="true" />
              <span>
                Seller authentication is prepared for Supabase Auth and is not yet
                connected. You can still use the{' '}
                <Link to="/compare" className="font-semibold text-[#FF572F] hover:underline">
                  rate comparator
                </Link>{' '}
                without signing in.
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {/* Email */}
            <div>
              <label
                htmlFor="login-email"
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
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@business.in"
                  value={form.email}
                  onChange={handleChange('email')}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'login-email-error' : undefined}
                  className={inputClass(Boolean(errors.email))}
                />
              </div>
              {errors.email && (
                <p id="login-email-error" className="mt-1 text-xs font-medium text-red-600">
                  {errors.email}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="login-password"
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
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={handleChange('password')}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'login-password-error' : undefined}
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
                <p id="login-password-error" className="mt-1 text-xs font-medium text-red-600">
                  {errors.password}
                </p>
              )}
            </div>

            {/* Remember me & Forgot password */}
            <div className="flex items-center justify-between gap-2 text-xs">
              <label className="inline-flex items-center gap-2 font-medium text-neutral-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.rememberMe}
                  onChange={handleChange('rememberMe')}
                  className="h-4 w-4 rounded border-neutral-300 text-[#FF572F] focus:ring-[#FF572F]"
                />
                Remember me
              </label>

              <button
                type="button"
                onClick={() => setShowForgotNote((prev) => !prev)}
                className="font-semibold text-[#FF572F] hover:underline cursor-pointer"
              >
                Forgot password?
              </button>
            </div>

            {showForgotNote && (
              <p className="rounded-xl border border-neutral-200 bg-[#F3F3F3] p-3 text-xs leading-relaxed text-neutral-600">
                Password recovery emails will be enabled once Supabase Authentication is
                connected to your project.
              </p>
            )}

            {statusMessage && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-medium leading-relaxed text-amber-900"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                <span>{statusMessage}</span>
              </div>
            )}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FF572F] px-6 py-3.5 text-sm font-bold tracking-wide text-white shadow-lg shadow-[#FF572F]/25 transition-all hover:bg-[#E54822] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B0B0B] cursor-pointer"
            >
              Login
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          <p className="mt-6 border-t border-neutral-100 pt-5 text-center text-sm text-neutral-600">
            New to RatePulse?{' '}
            <Link
              to="/register"
              className="font-bold text-[#FF572F] hover:underline"
            >
              Create Account
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
