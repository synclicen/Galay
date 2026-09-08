"use client";

interface GalayLogoProps {
  size?: number;
  showText?: boolean;
  className?: string;
}

export function GalayLogo({ size = 40, showText = false, className = "" }: GalayLogoProps) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div
        className="relative flex items-center justify-center rounded-xl galay-gradient-bg"
        style={{ width: size, height: size }}
      >
        <svg
          width={size * 0.6}
          height={size * 0.6}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Stylized "G" with film strip motif */}
          <defs>
            <linearGradient id="galay-g-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="oklch(0.95 0.08 88)" />
              <stop offset="50%" stopColor="oklch(0.92 0.04 280)" />
              <stop offset="100%" stopColor="oklch(0.95 0.08 88)" />
            </linearGradient>
          </defs>
          <path
            d="M32 14C29 11 25 9.5 21 9.5C13.5 9.5 9 14.5 9 24C9 33.5 13.5 38.5 21 38.5C25 38.5 29 37 32 34M24 24H36"
            stroke="url(#galay-g-grad)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <circle cx="36" cy="24" r="2.5" fill="url(#galay-g-grad)" />
        </svg>
      </div>
      {showText && (
        <div className="flex flex-col leading-tight">
          <span className="text-lg font-bold tracking-tight galay-gradient-text">
            Galay
          </span>
          <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            Gas sampai Overlay
          </span>
        </div>
      )}
    </div>
  );
}
