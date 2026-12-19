import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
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
import { validateLoginForm } from '../utils/authValidation';
import { useAuth } from '../context/AuthContext';
import {
  buildUrlWithoutOAuthErrors,
  consumePostAuthRedirect,
  extractOAuthCallbackError,
} from '../services/authService';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    signIn,
    signInWithGoogle,
    resetPassword,
    isConfigured,
    configError,
    authNotice,
    clearAuthNotice,
  } = useAuth();

  const [form, setForm] = useState({
    email: '',
    password: '',
    rememberMe: true,
  });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(() =>
    extractOAuthCallbackError(location.search, location.hash)
  );
  const [successMessage, setSuccessMessage] = useState('');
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
    const value = field === 'rememberMe' ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    setErrorMessage('');
    setSuccessMessage('');
    if (authNotice) clearAuthNotice();
  };

  const handleForgotPassword = async () => {
    setErrorMessage('');
    setSuccessMessage('');

    if (!isConfigured) {
      setErrorMessage(configError);
      return;
    }

    const trimmedEmail = form.email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrors((prev) => ({
        ...prev,
        email: 'Enter your registered email address first to receive a reset link.',
      }));
      return;
    }

    setIsResetting(true);
    const { error } = await resetPassword(trimmedEmail);
    setIsResetting(false);

    if (error) {
      setErrorMessage(error);
    } else {
      setSuccessMessage(
        `Password reset instructions have been sent to ${trimmedEmail} if an account exists.`
      );
    }
  };

  const handleGoogleSignIn = async () => {
    if (googleAuthLockRef.current || isGoogleLoading || isSubmitting) return;
    setErrorMessage('');
    setSuccessMessage('');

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
    setSuccessMessage('');

    const validation = validateLoginForm(form);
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
    const { error } = await signIn({
      email: form.email,
      password: form.password,
    });
    setIsSubmitting(false);

    if (error) {
      setErrorMessage(error);
      return;
    }

    const destination = location.state?.from || consumePostAuthRedirect() || '/';
    navigate(destination, { replace: true });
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
          className="pointer-events-none absolute -top-20 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-[#2563EB]/15 blur-3xl"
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
              Welcome Back to Shipora
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Sign in with your email and password to manage your Shipora session.
            </p>
          </div>

          {!isConfigured && (
            <div
              role="note"
              className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900"
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
              <span>
                {configError} You can still use the{' '}
                <Link to="/compare" className="font-semibold text-[#2563EB] hover:underline">
                  rate comparator
                </Link>{' '}
                without signing in.
              </span>
            </div>
          )}

          {authNotice && (
            <div
              role="status"
              className="mt-5 flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-[#F1F5F9] p-3.5 text-xs leading-relaxed text-slate-700"
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
              <span>{authNotice}</span>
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
                <p id="login-password-error" className="mt-1 text-xs font-medium text-red-600">
                  {errors.password}
                </p>
              )}
            </div>

            {/* Remember me & Forgot password */}
            <div className="flex items-center justify-between gap-2 text-xs">
              <label className="inline-flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.rememberMe}
                  onChange={handleChange('rememberMe')}
                  className="h-4 w-4 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
                />
                Remember me
              </label>

              <button
                type="button"
                disabled={isResetting}
                onClick={handleForgotPassword}
                className="font-semibold text-[#2563EB] hover:underline disabled:opacity-60 cursor-pointer"
              >
                {isResetting ? 'Sending reset...' : 'Forgot password?'}
              </button>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium leading-relaxed text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium leading-relaxed text-emerald-900"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
                <span>{successMessage}</span>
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
                  Signing in...
                </>
              ) : (
                <>
                  Login
                  <ArrowRight className="shipora-btn-arrow h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <GoogleAuthButton
            onClick={handleGoogleSignIn}
            isLoading={isGoogleLoading}
            disabled={isSubmitting}
          />

          <p className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
            New to Shipora?{' '}
            <Link to="/register" className="font-bold text-[#2563EB] hover:underline">
              Create Account
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
