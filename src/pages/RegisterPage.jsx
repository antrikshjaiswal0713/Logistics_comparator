import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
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
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import BrandLogo from '../components/layout/BrandLogo';
import GoogleAuthButton from '../components/auth/GoogleAuthButton';
import { validateRegisterForm } from '../utils/authValidation';
import { useAuth } from '../context/AuthContext';
import {
  buildUrlWithoutOAuthErrors,
  extractOAuthCallbackError,
} from '../services/authService';

const INITIAL_FORM = {
  fullName: '',
  email: '',
  mobile: '',
  password: '',
  confirmPassword: '',
};

export default function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signUp, signInWithGoogle, isConfigured, configError } = useAuth();

  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(() =>
    extractOAuthCallbackError(location.search, location.hash)
  );
  const [confirmationEmail, setConfirmationEmail] = useState('');
  const googleAuthLockRef = useRef(false);

  useEffect(() => {
    const callbackError = extractOAuthCallbackError(location.search, location.hash);
    if (!callbackError) return;

    setErrorMessage(callbackError);
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      const cleanedUrl = buildUrlWithoutOAuthErrors(window.location.href);
      if (cleanedUrl) {
        window.history.replaceState(window.history.state, '', cleanedUrl);
      }
    }
  }, [location.search, location.hash]);

  const handleChange = (field) => (e) => {
    let val = e.target.value;
    if (field === 'mobile') {
      val = val.replace(/\D/g, '').slice(0, 10);
    }
    setForm((prev) => ({ ...prev, [field]: val }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    setErrorMessage('');
    setConfirmationEmail('');
  };

  const handleGoogleSignUp = async () => {
    if (googleAuthLockRef.current || isGoogleLoading || isSubmitting) return;
    setErrorMessage('');
    setConfirmationEmail('');

    if (!isConfigured) {
      setErrorMessage(configError);
      return;
    }

    googleAuthLockRef.current = true;
    setIsGoogleLoading(true);

    const res = await signInWithGoogle({
      redirectFrom: location.state?.from,
    });

    if (res?.error) {
      googleAuthLockRef.current = false;
      setIsGoogleLoading(false);
      setErrorMessage(res.error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting || isGoogleLoading) return;
    setErrorMessage('');
    setConfirmationEmail('');

    const validation = validateRegisterForm(form);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    if (!isConfigured) {
      setErrorMessage(configError);
      return;
    }

    setIsSubmitting(true);
    const { requiresEmailConfirmation, error } = await signUp({
      fullName: form.fullName,
      email: form.email,
      mobile: form.mobile,
      password: form.password,
    });
    setIsSubmitting(false);

    if (error) {
      setErrorMessage(error);
      return;
    }

    if (requiresEmailConfirmation) {
      const registeredEmail = form.email.trim();
      setForm(INITIAL_FORM);
      setConfirmationEmail(registeredEmail);
      return;
    }

    navigate('/', { replace: true });
  };

  const inputClass = (hasError) =>
    `w-full rounded-xl border bg-slate-50/80 py-2.5 pl-10 pr-10 text-sm font-medium text-[#101C2C] placeholder:text-slate-400 transition-all focus:bg-white focus:outline-none focus:ring-4 ${
      hasError
        ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
        : 'border-slate-200 hover:border-slate-300 focus:border-[#2563EB] focus:ring-[#2563EB]/15'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-[#101C2C] text-white">
      <Navbar />

      <main className="relative flex flex-1 items-center justify-center overflow-hidden px-4 pt-28 pb-16 sm:px-6">
        <div
          className="pointer-events-none absolute -top-20 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-[#20C997]/15 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200/20 bg-white p-6 text-[#101C2C] shadow-2xl shadow-[#101C2C]/60 sm:p-8">
          <div
            className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#2563EB] via-[#20C997] to-[#FF8A24]"
            aria-hidden="true"
          />
          <div className="flex flex-col items-center pt-1 text-center">
            <Link to="/" aria-label="Shipora Home">
              <BrandLogo dark size="auth" />
            </Link>
            <h1 className="font-display mt-5 text-2xl font-extrabold tracking-tight text-[#101C2C]">
              Create Your Shipora Account
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Register with your email and password to create a Shipora account.
            </p>
          </div>

          {!isConfigured && (
            <div
              role="note"
              className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900"
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
              <span>{configError}</span>
            </div>
          )}

          {confirmationEmail && (
            <div
              role="status"
              className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs leading-relaxed text-emerald-900"
            >
              <div className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-bold text-emerald-950">Check your inbox to verify</p>
                  <p className="mt-1">
                    We sent a confirmation link to{' '}
                    <strong className="font-semibold">{confirmationEmail}</strong>. Please
                    confirm your email address before signing in.
                  </p>
                  <Link
                    to="/login"
                    className="mt-2 inline-block font-bold text-[#2563EB] hover:underline"
                  >
                    Go to Login &rarr;
                  </Link>
                </div>
              </div>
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
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-500 transition-colors hover:text-[#101C2C] cursor-pointer"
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
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-500 transition-colors hover:text-[#101C2C] cursor-pointer"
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

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium leading-relaxed text-red-800"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                  aria-hidden="true"
                />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || isGoogleLoading}
              className="shipora-btn-primary flex w-full items-center justify-center gap-2 rounded-2xl bg-[#2563EB] px-6 py-3.5 text-sm font-bold tracking-wide text-white shadow-lg shadow-[#2563EB]/25 hover:bg-[#1D4ED8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#101C2C] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-75 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Creating Account...
                </>
              ) : (
                <>
                  Create Account
                  <ArrowRight className="shipora-btn-arrow h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <GoogleAuthButton
            onClick={handleGoogleSignUp}
            isLoading={isGoogleLoading}
            disabled={isSubmitting}
          />

          <p className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-[#2563EB] hover:underline">
              Login
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
