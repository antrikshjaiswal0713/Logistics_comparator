import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, FileText } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';

const LEGAL_COPY = {
  privacy: {
    badge: 'Privacy Policy',
    title: 'Privacy & Data Handling',
    icon: ShieldCheck,
    sections: [
      {
        heading: 'Information You Enter',
        body: 'RatePulse processes pickup PIN codes, delivery PIN codes, parcel weight, and box dimensions in your browser to calculate volumetric and chargeable weights.',
      },
      {
        heading: 'Authentication & Storage',
        body: 'User login and saved quote history will be stored via Supabase when configured. No courier API credentials or private keys are exposed in frontend code.',
      },
      {
        heading: 'Questions',
        body: 'If you have questions about how data is handled on RatePulse, please reach out through our Contact Us page.',
      },
    ],
  },
  terms: {
    badge: 'Terms & Conditions',
    title: 'Terms of Use',
    icon: FileText,
    sections: [
      {
        heading: 'Independent Comparison Service',
        body: 'RatePulse is an independent courier rate comparison platform and does not directly operate parcel pickup, transit, or delivery services.',
      },
      {
        heading: 'Illustrative Sample Rates',
        body: 'Until authorized carrier APIs are connected, displayed comparison figures are illustrative sample estimates only and do not constitute binding courier quotes.',
      },
      {
        heading: 'Chargeable Weight Rules',
        body: 'Calculations use a standard volumetric divisor of 5000 ((L × W × H) / 5000). Actual divisors, slab rounding, and surcharges may vary by courier provider.',
      },
    ],
  },
};

export default function LegalPage({ type = 'privacy' }) {
  const content = LEGAL_COPY[type] || LEGAL_COPY.privacy;
  const Icon = content.icon;

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0B0B] text-white">
      <Navbar />

      <main className="flex-1 px-4 pt-28 pb-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl rounded-3xl border border-white/15 bg-white p-6 text-[#0B0B0B] shadow-2xl sm:p-10">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#FF572F] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Home
          </Link>

          <div className="mt-5 flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FF572F]/10 text-[#FF572F]">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                {content.badge}
              </span>
              <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                {content.title}
              </h1>
            </div>
          </div>

          <div className="mt-8 space-y-6 border-t border-neutral-200 pt-6">
            {content.sections.map((sec) => (
              <section key={sec.heading}>
                <h2 className="font-display text-lg font-extrabold text-[#0B0B0B]">
                  {sec.heading}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
                  {sec.body}
                </p>
              </section>
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
