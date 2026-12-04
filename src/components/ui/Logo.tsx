import { cn } from "@/lib/cn";

export function Logo({ className, showText = true }: { className?: string; showText?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      {/* The V brand mark: the same artwork as the app icon and the store listing (blue gradient square, white
          V-tick and dot). Fixed brand colours on purpose: it is a picture, not a themed glyph. */}
      <svg width="32" height="32" viewBox="0 0 512 512" aria-hidden>
        <defs>
          <linearGradient id="invotick-v-gradient" gradientUnits="userSpaceOnUse" x1="43.55" y1="-20.12" x2="465.24" y2="527.96">
            <stop offset="0" stopColor="#5D84F2" />
            <stop offset="0.43" stopColor="#2C62D6" />
            <stop offset="1" stopColor="#0A4BBE" />
          </linearGradient>
        </defs>
        <rect width="512" height="512" rx="100" fill="url(#invotick-v-gradient)" />
        <g transform="translate(-154.5 -100.5) scale(1.63)" fill="#fff">
          <path d="M277.47,269.32c-53.92,86.34 -49.68,10.92 -97.74,-44.48 26.09,3.77 46.35,29.99 59.59,25.13 18.37,-6.74 71.15,-99.04 139.11,-94.41 -30.15,7.33 -85.31,88.7 -100.96,113.76" fillRule="evenodd" />
          <path d="M155.8,185.41l21.2,34.38 0.14,-0.02c0.52,-0.09 1.05,-0.13 1.58,-0.1 16.2,0.78 25.8,8.13 37.36,15.02 2.59,1.54 11.12,7.24 16.37,9.07l-42.57,-70.66 -4.6,-7.5c-4.77,-7.79 -17.74,-7.3 -24.01,-2.93h0c-7.79,4.77 -10.23,14.96 -5.46,22.75Z" fillRule="evenodd" />
          <path d="M164.05,133.13L164.05,133.13A16.1,16.11 57.74,0 1,159.03 155.35L158.3,155.81A16.1,16.11 57.74,0 1,136.08 150.8L136.08,150.8A16.1,16.11 57.74,0 1,141.11 128.58L141.83,128.12A16.1,16.11 57.74,0 1,164.05 133.13z" />
        </g>
      </svg>
      {showText && (
        <span className="text-xl font-extrabold tracking-tight text-[var(--color-on-surface)]">
          Invotick
        </span>
      )}
    </span>
  );
}
