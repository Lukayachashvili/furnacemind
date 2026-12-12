"use client";

import React from "react";

interface FurnaceMindLogoProps {
  size?: number;
}

/**
 * Original FurnaceMind "Tri-Arc Crucible" brand mark:
 * Chamfered refractory octagon housing three Søderberg graphite electrodes
 * converging over a molten silicomanganese bath, linked by a 3-node closed-loop AI arc.
 */
export function FurnaceMindLogo({ size = 40 }: FurnaceMindLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="brand-logo-svg"
    >
      <defs>
        <linearGradient id="fmShellBg" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e1915" />
          <stop offset="100%" stopColor="#0c0a08" />
        </linearGradient>
        <linearGradient id="fmRim" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffb84d" />
          <stop offset="50%" stopColor="#ff6b1a" />
          <stop offset="100%" stopColor="#8b5cf6" />
        </linearGradient>
        <linearGradient id="fmMolten" x1="16" y1="36" x2="48" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffe08a" />
          <stop offset="45%" stopColor="#ff8c24" />
          <stop offset="100%" stopColor="#ea4c0d" />
        </linearGradient>
        <linearGradient id="fmElectrode" x1="0" y1="12" x2="0" y2="35" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f3ede4" />
          <stop offset="100%" stopColor="#9d9184" />
        </linearGradient>
      </defs>

      {/* Chamfered refractory octagon shell */}
      <path
        d="M19 4H45L60 19V45L45 60H19L4 45V19L19 4Z"
        fill="url(#fmShellBg)"
        stroke="url(#fmRim)"
        strokeWidth="2.4"
      />

      {/* Inner crucible chamber frame */}
      <path
        d="M14 23H50L46.5 46C46 49.4 43.1 52 39.6 52H24.4C20.9 52 18 49.4 17.5 46L14 23Z"
        fill="#0a0807"
        stroke="rgba(255, 184, 77, 0.32)"
        strokeWidth="1.4"
      />

      {/* Molten silicomanganese bath */}
      <path
        d="M18.4 39.5C22.8 37.2 27.1 41.2 32 39.2C36.9 37.2 41.2 41.2 45.6 39.5L44.6 45.6C44.2 48.2 42 50 39.3 50H24.7C22 50 19.8 48.2 19.4 45.6L18.4 39.5Z"
        fill="url(#fmMolten)"
      />

      {/* Three Søderberg electrodes (3-phase AC) */}
      <rect x="20.5" y="11" width="4.2" height="22" rx="1.6" fill="url(#fmElectrode)" />
      <rect x="29.9" y="9" width="4.2" height="25.5" rx="1.6" fill="#fff8ee" />
      <rect x="39.3" y="11" width="4.2" height="22" rx="1.6" fill="url(#fmElectrode)" />

      {/* Closed-loop AI neural arc linking the three electrode tips */}
      <path
        d="M22.6 33.5C26 36.6 29 36.6 32 35.2C35 36.6 38 36.6 41.4 33.5"
        stroke="#c084fc"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="22.6" cy="33.5" r="2.1" fill="#ffe8a3" />
      <circle cx="32" cy="35.2" r="2.5" fill="#ffffff" />
      <circle cx="41.4" cy="33.5" r="2.1" fill="#ffe8a3" />
    </svg>
  );
}
