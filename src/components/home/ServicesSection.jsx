import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Package, Zap, Truck, Plane, Banknote, ShoppingBag } from 'lucide-react';

const SERVICE_CATEGORIES = [
  {
    id: 'domestic',
    title: 'Domestic Shipping',
    tag: 'Pan-India Coverage',
    description:
      'Compare standard intercity and intracity parcel shipping rates across serviceable Indian PIN codes.',
    image: '/images/service-warehouse.jpg',
    imageAlt: 'High-bay logistics warehouse with pallet racks and parcel staging',
    icon: Package,
  },
  {
    id: 'express',
    title: 'Express Delivery',
    tag: 'Priority Transit',
    description:
      'Evaluate faster transit options when urgent delivery timelines matter more than lowest base cost.',
    image: '/images/service-port.jpg',
    imageAlt: 'Illuminated logistics hub operating at night',
    icon: Zap,
  },
  {
    id: 'surface',
    title: 'Surface Shipping',
    tag: 'Cost-Effective',
    description:
      'Compare economical road and surface freight options suited for heavier parcels and bulk shipments.',
    image: '/images/service-containers.jpg',
    imageAlt: 'Intermodal freight containers staged for surface movement at night',
    icon: Truck,
  },
  {
    id: 'air',
    title: 'Air Shipping',
    tag: 'Long-Distance Speed',
    description:
      'Compare air cargo parcel options for rapid metro-to-metro and cross-country fulfillment.',
    image: '/images/service-air.jpg',
    imageAlt: 'Cargo aircraft taking off at dusk',
    icon: Plane,
  },
  {
    id: 'cod',
    title: 'COD Shipping',
    tag: 'Prepaid vs. COD',
    description:
      'Check how Cash on Delivery availability and handling charges compare against Prepaid shipments.',
    image: '/images/service-cod.jpg',
    imageAlt: 'Seller preparing and sealing a parcel box for dispatch',
    icon: Banknote,
  },
  {
    id: 'ecommerce',
    title: 'E-commerce Shipping',
    tag: 'D2C & Sellers',
    description:
      'Compare chargeable weight rules and rate trade-offs built for online stores and small businesses.',
    image: '/images/hero-logistics.jpg',
    imageAlt: 'Modern night freight terminal supporting e-commerce dispatch',
    icon: ShoppingBag,
  },
];

export default function ServicesSection({ onCompareClick }) {
  return (
    <section
      id="services"
      className="scroll-mt-20 bg-[#101C2C] py-16 text-white sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#FF8A24]">
              Shipping Modes We Compare
            </span>
            <h2 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              ONE PLATFORM. MULTIPLE SHIPPING OPTIONS.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              Review weight rules, transit preferences, and Prepaid vs. COD options across
              shipping categories before choosing a courier partner.
            </p>
          </div>

          <button
            type="button"
            onClick={onCompareClick}
            className="shipora-btn-primary inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-[#2563EB] px-6 py-3 text-xs font-bold uppercase tracking-wide text-white shadow-lg shadow-[#2563EB]/25 hover:bg-[#1D4ED8] focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#101C2C] md:self-auto cursor-pointer"
          >
            Compare Rates Now
            <ArrowUpRight className="shipora-btn-arrow h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Service Cards Grid with Uniform Image Aspect Ratio */}
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICE_CATEGORIES.map((service) => {
            const Icon = service.icon;
            return (
              <article
                key={service.id}
                className="group relative flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#17263B] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#2563EB] hover:shadow-2xl hover:shadow-[#2563EB]/20 focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]"
              >
                {/* Consistent 16:10 Image Container */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#101C2C]">
                  <img
                    src={service.image}
                    alt={service.imageAlt}
                    loading="lazy"
                    className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-[#17263B] via-[#17263B]/25 to-transparent"
                    aria-hidden="true"
                  />
                  <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#101C2C]/80 px-3 py-1 text-[11px] font-semibold text-slate-100 backdrop-blur-md">
                    <Icon className="h-3.5 w-3.5 text-[#FF8A24]" aria-hidden="true" />
                    {service.tag}
                  </span>
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <h3 className="font-display text-lg font-extrabold text-white transition-colors group-hover:text-[#20C997]">
                      {service.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-300">
                      {service.description}
                    </p>
                  </div>

                  <div className="mt-5 border-t border-white/10 pt-4">
                    <Link
                      to={`/compare?service=${service.id}`}
                      state={{ openCalculator: true }}
                      aria-label={`Calculate shipping rates for ${service.title}`}
                      className="inline-flex items-center gap-1.5 rounded text-xs font-bold uppercase tracking-wide text-[#2563EB] transition-colors group-hover:text-white hover:text-white focus:outline-none after:absolute after:inset-0 after:content-['']"
                    >
                      <span>Calculate for {service.title}</span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
