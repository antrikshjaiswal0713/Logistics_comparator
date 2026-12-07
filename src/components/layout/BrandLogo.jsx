import React from 'react';

export default function BrandLogo({ dark = false }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF572F] text-white shadow-sm shadow-[#FF572F]/30">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M4 7.5L12 3L20 7.5V16.5L12 21L4 16.5V7.5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M12 12L20 7.5M12 12V21M12 12L4 7.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span
        className={`font-display text-lg font-extrabold tracking-tight ${
          dark ? 'text-[#0B0B0B]' : 'text-white'
        }`}
      >
        Rate<span className="text-[#FF572F]">Pulse</span>
      </span>
    </span>
  );
}
