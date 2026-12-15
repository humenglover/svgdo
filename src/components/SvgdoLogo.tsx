"use client";

import { useId } from "react";

export function SvgdoLogo({ className }: { className?: string }) {
  const uniqueId = useId().replace(/:/g, "");
  const gradientId = `do-grad-${uniqueId}`;
  const gradientUrl = `url(#${gradientId})`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 160 50"
      className={className}
      aria-label="SVGDO"
    >
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#fbbf24" />
        </linearGradient>
      </defs>

      <text
        x="2"
        y="38"
        fill="currentColor"
        style={{
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
          fontWeight: 900,
          fontSize: 36,
          letterSpacing: "-1.5px",
        }}
      >
        SVG
      </text>

      <text
        x="76"
        y="38"
        fill={gradientUrl}
        style={{
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
          fontWeight: 500,
          fontSize: 36,
          letterSpacing: "-0.5px",
        }}
      >
        do
      </text>

      <circle cx="122" cy="36" r="4" fill="#fbbf24" />

      <path
        d="M 4,45 Q 60,40 128,45"
        fill="none"
        stroke={gradientUrl}
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
