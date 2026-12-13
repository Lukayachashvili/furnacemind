"use client";

import React from "react";

interface FurnaceMindLogoProps {
  size?: number;
}

/**
 * Original FurnaceMind "Tri-Arc Crucible" brand mark:
 * Chamfered refractory octagon housing three Søderberg graphite electrodes
 * converging over a silicomanganese bath, rendered in matte industrial mineral tones.
 */
export function FurnaceMindLogo({ size = 36 }: FurnaceMindLogoProps) {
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
      {/* Chamfered cast-graphite octagon shell */}
      <path
        d="M19 4H45L60 19V45L45 60H19L4 45V19L19 4Z"
        fill="#1E201D"
        stroke="#4B4E47"
        strokeWidth="2"
      />

      {/* Inner refractory crucible chamber */}
      <path
        d="M14 23H50L46.5 46C46 49.4 43.1 52 39.6 52H24.4C20.9 52 18 49.4 17.5 46L14 23Z"
        fill="#2A2D28"
        stroke="#75776E"
        strokeWidth="1.25"
      />

      {/* Matte kiln-terracotta molten silicomanganese bath */}
      <path
        d="M18.4 39.5C22.8 37.4 27.1 41.0 32 39.2C36.9 37.4 41.2 41.0 45.6 39.5L44.6 45.6C44.2 48.2 42 50 39.3 50H24.7C22 50 19.8 48.2 19.4 45.6L18.4 39.5Z"
        fill="#B95835"
      />

      {/* Three Søderberg electrodes (3-phase AC) */}
      <rect x="20.5" y="11" width="4.2" height="22" rx="1.4" fill="#DDD8CE" />
      <rect x="29.9" y="9" width="4.2" height="25.5" rx="1.4" fill="#F7F5F0" />
      <rect x="39.3" y="11" width="4.2" height="22" rx="1.4" fill="#DDD8CE" />

      {/* Control-loop link across electrode tips */}
      <path
        d="M22.6 33.5C26 36.4 29 36.4 32 35.1C35 36.4 38 36.4 41.4 33.5"
        stroke="#8FB3A4"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="22.6" cy="33.5" r="2" fill="#E39B6D" />
      <circle cx="32" cy="35.1" r="2.3" fill="#F7F5F0" />
      <circle cx="41.4" cy="33.5" r="2" fill="#E39B6D" />
    </svg>
  );
}
