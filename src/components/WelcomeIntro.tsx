import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { WaymarkLogo } from './WaymarkLogo';

interface WelcomeIntroProps {
  onComplete: () => void;
}

export const WelcomeIntro: React.FC<WelcomeIntroProps> = ({ onComplete }) => {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onComplete();
    }, 3900);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, y: -18 }}
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 bg-[#F4EFE4] text-[#261E18] overflow-hidden flex flex-col items-center justify-center px-6"
    >
      {/* Vintage airmail hairline along top & bottom edges */}
      <div
        aria-hidden="true"
        className="airmail-trim absolute top-0 inset-x-0 h-[3px]"
      />
      <div
        aria-hidden="true"
        className="airmail-trim absolute bottom-0 inset-x-0 h-[3px]"
      />

      {/* Archival atlas coordinate grid & subtle warm vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-65"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, #C8BCA6 1px, transparent 0)',
          backgroundSize: '34px 34px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, transparent 48%, rgba(128, 103, 72, 0.14) 100%)',
        }}
      />

      {/* Skip control */}
      <div className="absolute top-6 right-6 z-20">
        <button
          type="button"
          onClick={onComplete}
          className="px-3.5 py-1.5 text-xs font-medium text-[#5C4F42] hover:text-[#261E18] bg-[#FCF9F2]/90 border border-[#D8CEBC] hover:border-[#BCA98E] rounded-md transition-colors cursor-pointer whitespace-nowrap"
        >
          Skip Intro
        </button>
      </div>

      {/* Swaying nostalgic travel-poster flight ribbons + gliding aircraft */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
      >
        <svg
          viewBox="0 0 1440 520"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-[115vw] max-w-none h-[440px] md:h-[520px]"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <linearGradient id="ribbon-navy" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#234B6E" stopOpacity="0" />
              <stop offset="35%" stopColor="#234B6E" stopOpacity="0.82" />
              <stop offset="75%" stopColor="#3B6E8C" stopOpacity="0.62" />
              <stop offset="100%" stopColor="#5C8CA6" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="ribbon-ochre" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#C17D2A" stopOpacity="0" />
              <stop offset="35%" stopColor="#C17D2A" stopOpacity="0.82" />
              <stop offset="75%" stopColor="#D99B43" stopOpacity="0.62" />
              <stop offset="100%" stopColor="#E6B86E" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="ribbon-sage" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#2E6A4C" stopOpacity="0" />
              <stop offset="40%" stopColor="#3D7F63" stopOpacity="0.72" />
              <stop offset="80%" stopColor="#234B6E" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#2E6A4C" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="ribbon-crimson" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#A93B2C" stopOpacity="0" />
              <stop offset="40%" stopColor="#A93B2C" stopOpacity="0.72" />
              <stop offset="75%" stopColor="#C96F3A" stopOpacity="0.58" />
              <stop offset="100%" stopColor="#D99B43" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Ribbon 1 — Vintage Aviation Navy */}
          <motion.path
            d="M -120 330 C 180 410, 380 150, 720 250 C 1020 340, 1210 120, 1580 190"
            stroke="url(#ribbon-navy)"
            strokeWidth="12"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0, y: 12 }}
            animate={{
              pathLength: [0, 1, 1],
              opacity: [0, 0.92, 0],
              y: [12, -14, 6, -18],
              x: [0, 24, 90],
            }}
            transition={{
              duration: 3.4,
              times: [0, 0.55, 1],
              ease: [0.16, 1, 0.3, 1],
            }}
          />

          {/* Ribbon 2 — Kodachrome Ochre Gold */}
          <motion.path
            d="M -140 355 C 160 435, 410 185, 745 275 C 1040 355, 1230 155, 1590 215"
            stroke="url(#ribbon-ochre)"
            strokeWidth="9"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0, y: -8 }}
            animate={{
              pathLength: [0, 1, 1],
              opacity: [0, 0.85, 0],
              y: [-8, 16, -12, 14],
              x: [0, 32, 110],
            }}
            transition={{
              duration: 3.5,
              delay: 0.08,
              times: [0, 0.55, 1],
              ease: [0.16, 1, 0.3, 1],
            }}
          />

          {/* Ribbon 3 — Passport Forest Sage */}
          <motion.path
            d="M -100 305 C 210 385, 360 125, 700 225 C 1005 315, 1200 100, 1560 165"
            stroke="url(#ribbon-sage)"
            strokeWidth="7"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0, y: 8 }}
            animate={{
              pathLength: [0, 1, 1],
              opacity: [0, 0.78, 0],
              y: [8, -10, 12, -8],
              x: [0, 20, 85],
            }}
            transition={{
              duration: 3.3,
              delay: 0.14,
              times: [0, 0.55, 1],
              ease: [0.16, 1, 0.3, 1],
            }}
          />

          {/* Ribbon 4 — Airmail Postmark Crimson */}
          <motion.path
            d="M -130 375 C 190 450, 440 205, 760 295 C 1070 380, 1250 175, 1600 235"
            stroke="url(#ribbon-crimson)"
            strokeWidth="4.5"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{
              pathLength: [0, 1, 1],
              opacity: [0, 0.78, 0],
              y: [0, 14, -10, 10],
              x: [0, 40, 120],
            }}
            transition={{
              duration: 3.45,
              delay: 0.18,
              times: [0, 0.58, 1],
              ease: [0.16, 1, 0.3, 1],
            }}
          />
        </svg>

        {/* Swaying Flight Aircraft soaring across the ribbons */}
        <motion.div
          initial={{ x: '-58vw', y: 95, rotate: -14, opacity: 0, scale: 0.85 }}
          animate={{
            x: ['-58vw', '-18vw', '14vw', '62vw'],
            y: [95, -42, 26, -78],
            rotate: [-14, -22, 10, -18],
            opacity: [0, 1, 1, 0],
            scale: [0.85, 1.08, 1.04, 0.92],
          }}
          transition={{
            duration: 2.9,
            times: [0, 0.36, 0.68, 1],
            ease: [0.22, 1, 0.36, 1],
          }}
          className="absolute z-10"
        >
          <svg
            width="76"
            height="76"
            viewBox="0 0 64 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="drop-shadow-sm"
          >
            <path
              d="M57 25.5L38.2 29.8L22.5 11.5L16.4 13.1L25.6 31.8L12.5 34.8L7.5 29.5L3.8 30.6L7.4 39.2L11.2 46.8L14.9 45.7L14.1 39.2L27.5 36.8L24.5 54.4L30.7 52.8L41.5 34.2L57.8 30.4C59.8 29.9 60.8 28.4 60.4 26.8C60 25.4 58.6 25.1 57 25.5Z"
              fill="#261E18"
            />
            <path
              d="M38.2 29.8L22.5 11.5L19.4 12.3L31.4 31.2L38.2 29.8Z"
              fill="#A93B2C"
            />
          </svg>
        </motion.div>
      </div>

      {/* Center Waymark Flight Logo & Archival Welcome Card */}
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{
          duration: 0.75,
          delay: 0.55,
          ease: [0.16, 1, 0.3, 1],
        }}
        className="relative z-10 text-center max-w-lg flex flex-col items-center bg-[#FCF9F2]/90 backdrop-blur-[2px] border border-[#D8CEBC] rounded-xl px-8 py-9 shadow-[0_6px_28px_rgba(38,30,24,0.08)]"
      >
        {/* Waymark Flight Emblem */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="mb-5"
        >
          <WaymarkLogo size="lg" />
        </motion.div>

        <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#261E18]">
          Waymark
        </h1>

        <p className="mt-3 text-sm sm:text-base text-[#5C4F42] leading-relaxed text-balance">
          Welcome aboard. Chart constraint-verified journeys in INR or global currencies, explore live international flight routes, and export straight to your calendar.
        </p>

        {/* Enter CTA + Nostalgic progress rail */}
        <div className="mt-7 flex flex-col items-center gap-4">
          <button
            type="button"
            onClick={onComplete}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#FCF9F2] bg-[#234B6E] hover:bg-[#1B3A56] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            Open Travel Planner
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="w-44 h-1 bg-[#E5DCCB] rounded-full overflow-hidden">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 3.6, ease: 'linear' }}
              style={{ transformOrigin: 'left center' }}
              className="h-full bg-gradient-to-r from-[#234B6E] via-[#C17D2A] to-[#A93B2C]"
            />
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
