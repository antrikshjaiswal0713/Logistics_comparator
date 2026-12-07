import React from 'react';
import { Globe, Info, Package, ArrowUpRight } from 'lucide-react';
import {
  DOMESTIC_ECOMMERCE_COURIERS,
  INDUSTRY_DIRECTORY_NOTICE,
  INTEGRATION_STATUS_LABEL,
  INTERNATIONAL_EXPRESS_COURIERS,
} from '../../data/courierDirectory';

function getMonogram(name) {
  const words = name.replace(/^the\s+/i, '').trim().split(/\s+/);
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return (words[0][0] + words[1][0]).toUpperCase();
}

function CourierCompanyGrid({ title, subtitle, icon: Icon, companies }) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0B0B0B] text-[#FF572F]">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-display text-lg font-extrabold tracking-tight text-[#0B0B0B] sm:text-xl">
              {title}
            </h3>
            <p className="text-xs text-neutral-500 sm:text-sm">{subtitle}</p>
          </div>
        </div>

        <span className="rounded-full border border-neutral-200 bg-[#F3F3F3] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-neutral-600">
          {companies.length} Companies
        </span>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {companies.map((company) => (
          <article
            key={company.id}
            className="group flex h-full min-h-[152px] flex-col justify-between rounded-2xl border border-neutral-200 bg-[#F3F3F3]/60 p-5 transition-all duration-200 hover:-translate-y-1 hover:border-[#FF572F]/60 hover:bg-white hover:shadow-lg hover:shadow-black/5"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <span
                  aria-hidden="true"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B0B0B] font-display text-xs font-extrabold tracking-wider text-white transition-colors group-hover:bg-[#FF572F]"
                >
                  {getMonogram(company.name)}
                </span>
                <span className="rounded-full border border-neutral-200 bg-white px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-neutral-600">
                  {company.category}
                </span>
              </div>

              <h4 className="font-display mt-4 text-base font-extrabold text-[#0B0B0B]">
                {company.name}
              </h4>
            </div>

            <div className="mt-4 border-t border-neutral-200/80 pt-3">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-neutral-600">
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500"
                  aria-hidden="true"
                />
                {INTEGRATION_STATUS_LABEL}
              </span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export default function CourierCompaniesSection({ onCompareClick }) {
  return (
    <section
      id="courier-partners"
      className="scroll-mt-20 bg-white py-16 text-[#0B0B0B] sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF572F]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FF572F]">
              Industry Landscape
            </span>
            <h2 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-[#0B0B0B] sm:text-4xl">
              Courier Companies Across the Logistics Industry
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-neutral-600 sm:text-base">
              Explore well-known courier and logistics companies operating in India and
              internationally. RatePulse aims to make it easier to evaluate shipping
              options across different delivery networks.
            </p>
          </div>

          <button
            type="button"
            onClick={onCompareClick}
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-[#0B0B0B] px-6 py-3 text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-[#FF572F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF572F] md:self-auto cursor-pointer"
          >
            Open Rate Calculator
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Grouped Courier Grids */}
        <div className="mt-12 space-y-12">
          <CourierCompanyGrid
            title="Domestic and E-commerce Courier Companies"
            subtitle="Major parcel, surface, air, and e-commerce logistics operators across India."
            icon={Package}
            companies={DOMESTIC_ECOMMERCE_COURIERS}
          />

          <CourierCompanyGrid
            title="International and Express Courier Companies"
            subtitle="Global express and cross-border logistics networks serving international routes."
            icon={Globe}
            companies={INTERNATIONAL_EXPRESS_COURIERS}
          />
        </div>

        {/* Mandatory Transparency Notice */}
        <div
          role="note"
          className="mt-12 flex items-start gap-3 rounded-2xl border border-neutral-200 bg-[#0B0B0B] p-5 text-xs leading-relaxed text-neutral-300 sm:text-sm"
        >
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-[#FF572F]"
            aria-hidden="true"
          />
          <p>{INDUSTRY_DIRECTORY_NOTICE}</p>
        </div>
      </div>
    </section>
  );
}
