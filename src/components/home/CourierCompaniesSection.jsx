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
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#101C2C] text-[#20C997]">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-display text-lg font-extrabold tracking-tight text-[#101C2C] sm:text-xl">
              {title}
            </h3>
            <p className="text-xs text-slate-500 sm:text-sm">{subtitle}</p>
          </div>
        </div>

        <span className="rounded-full border border-slate-200 bg-[#F1F5F9] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-700">
          {companies.length} Companies
        </span>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {companies.map((company) => (
          <article
            key={company.id}
            className="group flex h-full min-h-[164px] min-w-0 flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-[#2563EB] hover:shadow-lg hover:shadow-[#101C2C]/8"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  aria-hidden="true"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#101C2C] font-display text-xs font-extrabold tracking-wider text-white transition-colors group-hover:bg-[#2563EB]"
                >
                  {getMonogram(company.name)}
                </span>
                <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-700">
                  {company.category}
                </span>
              </div>

              <h4 className="font-display mt-4 text-base font-extrabold text-[#101C2C]">
                {company.name}
              </h4>
            </div>

            <div className="mt-4 border-t border-slate-200/80 pt-3">
              <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#FF8A24]/35 bg-[#FF8A24]/10 px-2.5 py-1 text-[11px] font-semibold leading-tight text-[#101C2C]">
                <span
                  className="h-2 w-2 shrink-0 rounded-full bg-[#FF8A24]"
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
      id="courier-companies"
      className="scroll-mt-20 bg-white py-16 text-[#101C2C] sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2563EB]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
              Industry Landscape
            </span>
            <h2 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-[#101C2C] sm:text-4xl">
              Courier Companies Across the Logistics Industry
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Explore well-known courier and logistics companies operating in India and
              internationally. Shipora aims to make it easier to evaluate shipping options
              across different delivery networks.
            </p>
          </div>

          <button
            type="button"
            onClick={onCompareClick}
            className="shipora-btn-primary inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-[#2563EB] px-6 py-3 text-xs font-bold uppercase tracking-wide text-white shadow-md shadow-[#2563EB]/20 hover:bg-[#1D4ED8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#101C2C] focus-visible:ring-offset-2 md:self-auto cursor-pointer"
          >
            Open Rate Calculator
            <ArrowUpRight className="shipora-btn-arrow h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Status Distinction Legend */}
        <div className="mt-8 grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-[#F1F5F9] p-4 text-xs text-slate-700 sm:grid-cols-2 sm:p-5 sm:text-sm">
          <div className="flex items-start gap-2.5">
            <span
              className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#FF8A24]"
              aria-hidden="true"
            />
            <p>
              <strong className="text-[#101C2C]">Industry Directory Only:</strong>{' '}
              Listed companies are shown for reference and are <em>not</em> connected via
              live APIs or formal partnerships.
            </p>
          </div>
          <div className="flex items-start gap-2.5">
            <span
              className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#20C997]"
              aria-hidden="true"
            />
            <p>
              <strong className="text-[#101C2C]">Current Calculator Scope:</strong>{' '}
              Comparison results currently evaluate clearly labelled demonstration tiers
              until authorized carrier integrations are connected.
            </p>
          </div>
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
          className="mt-12 flex items-start gap-3 rounded-2xl border border-[#101C2C]/15 bg-[#101C2C] p-5 text-xs leading-relaxed text-slate-200 sm:text-sm"
        >
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-[#FF8A24]"
            aria-hidden="true"
          />
          <p>{INDUSTRY_DIRECTORY_NOTICE}</p>
        </div>
      </div>
    </section>
  );
}
