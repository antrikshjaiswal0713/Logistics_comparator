import React from 'react';

const SIZE_CLASSES = {
  nav: 'h-9 sm:h-11 lg:h-12',
  footer: 'h-12 sm:h-14',
  auth: 'h-14 sm:h-16',
};

/**
 * Official Shipora brand logo using the transparent SVG vector asset.
 * Uses the white-wordmark variant on dark midnight-navy backgrounds (#101C2C)
 * and the original navy-wordmark variant on light backgrounds while preserving
 * exact proportions, symbol colours, and full transparency.
 */
export default function BrandLogo({ dark = false, size = 'nav' }) {
  const heightClass = SIZE_CLASSES[size] || SIZE_CLASSES.nav;
  const logoSrc = dark
    ? '/assets/shipora-logo.svg'
    : '/assets/shipora-logo-dark-bg.svg';

  return (
    <span className="inline-flex items-center">
      <img
        src={logoSrc}
        alt="Shipora — Ship Smarter. Deliver Better."
        className={`${heightClass} w-auto max-w-full object-contain select-none ${
          !dark ? 'drop-shadow-[0_0_0.75px_rgba(255,255,255,0.35)]' : ''
        }`}
      />
    </span>
  );
}
