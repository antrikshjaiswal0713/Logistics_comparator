import React from 'react';
import { Loader2 } from 'lucide-react';

function GoogleLogo() {
  return (
    <svg
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

/**
 * Shared Google OAuth action button with OR separator for Shipora auth pages.
 */
export default function GoogleAuthButton({
  onClick,
  isLoading = false,
  disabled = false,
  testId = 'google-auth-button',
}) {
  return (
    <div className="mt-5">
      <div className="relative flex items-center py-1" aria-hidden="true">
        <div className="flex-grow border-t border-slate-200" />
        <span className="mx-3 shrink-0 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          OR
        </span>
        <div className="flex-grow border-t border-slate-200" />
      </div>

      <button
        type="button"
        data-testid={testId}
        onClick={onClick}
        disabled={disabled || isLoading}
        className="shipora-btn-secondary mt-3 flex w-full items-center justify-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-[#101C2C] shadow-sm transition-all hover:border-[#2563EB]/45 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" aria-hidden="true" />
            Connecting to Google...
          </>
        ) : (
          <>
            <GoogleLogo />
            Continue with Google
          </>
        )}
      </button>
    </div>
  );
}
