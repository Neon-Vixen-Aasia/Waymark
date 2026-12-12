import React from 'react';

interface WaymarkLogoProps {
  size?: 'sm' | 'lg';
  className?: string;
}

/**
 * Vintage aviation & travel-stamp emblem combining the Waymark compass arc
 * with a soaring flight silhouette.
 */
export const WaymarkLogo: React.FC<WaymarkLogoProps> = ({
  size = 'sm',
  className = '',
}) => {
  const isLarge = size === 'lg';
  const boxClasses = isLarge
    ? 'w-16 h-16 rounded-xl'
    : 'w-8 h-8 rounded-md';

  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center bg-[#234B6E] text-[#FCF9F2] border border-[#1B3A56] shadow-[0_1px_2px_rgba(38,30,24,0.16)] shrink-0 relative overflow-hidden ${boxClasses} ${className}`}
    >
      {/* Subtle vintage stamp inner hairline */}
      <span
        className={`pointer-events-none absolute inset-[2.5px] border border-[#E6D6B8]/35 ${
          isLarge ? 'rounded-[9px]' : 'rounded-[4px]'
        }`}
      />
      <svg
        width={isLarge ? 38 : 20}
        height={isLarge ? 38 : 20}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Dotted archival flight arc */}
        <path
          d="M5.5 26.5C10.5 24.5 15 19.5 19.5 15"
          stroke="#E5B96F"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeDasharray="2.2 3.2"
        />
        {/* Origin waypoint dot */}
        <circle cx="5.5" cy="26.5" r="2.1" fill="#D97B48" />
        {/* Crisp vintage airplane silhouette climbing toward top-right */}
        <path
          d="M29.4 7.4C28.7 6.7 27.3 7 25.9 8.1L21.3 11.7L11.6 9.3L9.4 11.1L16.7 15.6L13.1 19.2L9.5 18.7L7.9 20.1L11.6 22.3L13.8 26L15.2 24.4L14.7 20.8L18.3 17.2L22.8 24.5L24.6 22.3L22.2 12.6L28.7 10C29.9 9.2 30.1 8.1 29.4 7.4Z"
          fill="#FCF9F2"
        />
      </svg>
    </span>
  );
};
