import React, { useEffect } from 'react';
import { X, Lock } from 'lucide-react';

export default function AuthPreviewModal({ open, onClose }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-3xl border border-neutral-200 bg-white p-6 text-[#0B0B0B] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-4 top-4 rounded-xl p-2 text-neutral-500 transition-colors hover:bg-[#F3F3F3] hover:text-[#0B0B0B] cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FF572F]/10 text-[#FF572F]">
          <Lock className="h-5 w-5" aria-hidden="true" />
        </div>

        <h2 id="auth-modal-title" className="font-display mt-4 text-xl font-extrabold">
          Seller Login &amp; Saved Quotes
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-neutral-600">
          Seller accounts and saved shipment quotes are coming soon. Right now, you can
          use the shipment calculator on the homepage to check chargeable weight and
          prepare rate comparisons without signing in.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full rounded-2xl bg-[#0B0B0B] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-neutral-800 cursor-pointer"
        >
          Back to Calculator
        </button>
      </div>
    </div>
  );
}
