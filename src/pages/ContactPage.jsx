import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, MessageSquare, AlertCircle } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [errors, setErrors] = useState({});
  const [submittedNote, setSubmittedNote] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (form.message.trim().length < 10) {
      nextErrors.message = 'Enter a short message (at least 10 characters).';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setSubmittedNote('');
      return;
    }

    setErrors({});
    setSubmittedNote(
      'Thank you for checking our contact form. Backend email delivery is not connected yet — please configure a support endpoint or Supabase Edge Function to receive live inquiries.'
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#101C2C] text-white">
      <Navbar />

      <main className="flex-1 px-4 pt-28 pb-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl rounded-3xl border border-white/15 bg-white p-6 text-[#101C2C] shadow-2xl sm:p-10">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#2563EB] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Home
          </Link>

          <div className="mt-5 flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#2563EB]/10 text-[#2563EB]">
              <MessageSquare className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Support &amp; Partnerships
              </span>
              <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                Contact Shipora
              </h1>
            </div>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Have feedback on Shipora&apos;s rate calculator or courier comparison tools?
            Send us a message below.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="contact-name"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Your Name
              </label>
              <input
                id="contact-name"
                type="text"
                value={form.name}
                onChange={(e) => {
                  setForm((p) => ({ ...p, name: e.target.value }));
                  setErrors((p) => ({ ...p, name: undefined }));
                }}
                placeholder="Priya Nair"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-sm font-medium text-[#101C2C] focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#2563EB]/15"
              />
              {errors.name && (
                <p className="mt-1 text-xs font-medium text-red-600">{errors.name}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="contact-email"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Email Address
              </label>
              <input
                id="contact-email"
                type="email"
                value={form.email}
                onChange={(e) => {
                  setForm((p) => ({ ...p, email: e.target.value }));
                  setErrors((p) => ({ ...p, email: undefined }));
                }}
                placeholder="you@business.in"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-sm font-medium text-[#101C2C] focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#2563EB]/15"
              />
              {errors.email && (
                <p className="mt-1 text-xs font-medium text-red-600">{errors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Message
              </label>
              <textarea
                id="contact-message"
                rows={4}
                value={form.message}
                onChange={(e) => {
                  setForm((p) => ({ ...p, message: e.target.value }));
                  setErrors((p) => ({ ...p, message: undefined }));
                }}
                placeholder="Tell us how we can help..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-sm font-medium text-[#101C2C] focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#2563EB]/15"
              />
              {errors.message && (
                <p className="mt-1 text-xs font-medium text-red-600">{errors.message}</p>
              )}
            </div>

            {submittedNote && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-medium leading-relaxed text-amber-900"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
                  aria-hidden="true"
                />
                <span>{submittedNote}</span>
              </div>
            )}

            <button
              type="submit"
              className="shipora-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#2563EB] px-6 py-3.5 text-sm font-bold text-white hover:bg-[#1D4ED8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#101C2C] focus-visible:ring-offset-2 cursor-pointer"
            >
              <Mail className="shipora-btn-icon h-4 w-4" aria-hidden="true" />
              Send Message
            </button>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
}
