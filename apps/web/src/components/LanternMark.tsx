import { useId } from "react";

interface LanternMarkProps {
  size?: number;
  className?: string;
}

/**
 * 宋韵折纸天灯（Neo-Song Minimalism · Direction F · 朱砂正红版）官方品牌标识。
 */
export function LanternMark({ size = 22, className }: LanternMarkProps) {
  const uid = useId().replace(/:/g, "");
  const skyId = `lantern-sky-${uid}`;
  const haloId = `lantern-halo-${uid}`;
  const washiId = `lantern-washi-${uid}`;
  const emberId = `lantern-ember-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={skyId} x1="32" y1="0" x2="32" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0E1428" />
          <stop offset="100%" stopColor="#18244A" />
        </linearGradient>
        <radialGradient id={haloId} cx="0.5" cy="0.49" r="0.39">
          <stop offset="0%" stopColor="#FFF5E1" stopOpacity="0.20" />
          <stop offset="65%" stopColor="#C83226" stopOpacity="0.10" />
          <stop offset="100%" stopColor="#F9F5EB" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={washiId} x1="32" y1="13" x2="32" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBF2" />
          <stop offset="56%" stopColor="#F8E7CF" />
          <stop offset="100%" stopColor="#F0C5B3" />
        </linearGradient>
        <radialGradient id={emberId} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#FFF5DF" />
          <stop offset="100%" stopColor="#F05445" />
        </radialGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill={`url(#${skyId})`} />
      <circle cx="32" cy="31.5" r="24" fill={`url(#${haloId})`} />
      <path
        d="M24.2 14.2C27.2 13.3 36.8 13.3 39.8 14.2C43.8 15.6 47.2 19.6 47 26.2C46.8 33.4 44.2 41.2 41.2 47.6C39 50.2 25 50.2 22.8 47.6C19.8 41.2 17.2 33.4 17 26.2C16.8 19.6 20.2 15.6 24.2 14.2Z"
        fill={`url(#${washiId})`}
        stroke="#C83226"
        strokeOpacity="0.52"
        strokeWidth="1.2"
      />
      <path
        d="M32 13.7V49.2M26.5 14C24.6 23.5 25 36.5 27.2 48.8M37.5 14C39.4 23.5 39 36.5 36.8 48.8"
        stroke="#C83226"
        strokeOpacity="0.34"
        strokeWidth="1.05"
        strokeLinecap="round"
      />
      <path
        d="M17.5 26.4Q32 29.1 46.5 26.4M19.8 37.8Q32 40.3 44.2 37.8"
        stroke="#C83226"
        strokeOpacity="0.26"
        strokeWidth="0.95"
        strokeLinecap="round"
      />
      <ellipse cx="32" cy="48.2" rx="8.6" ry="2.5" fill="#C83226" fillOpacity="0.88" />
      <ellipse cx="32" cy="47.8" rx="4.2" ry="1.7" fill={`url(#${emberId})`} />
      <path
        d="M32 41.8C33.9 44.2 34 47.4 32 48.4C30 47.4 30.1 44.2 32 41.8Z"
        fill="#C83226"
      />
      <circle cx="32" cy="46.2" r="1.25" fill="#FFF5DF" />
    </svg>
  );
}
