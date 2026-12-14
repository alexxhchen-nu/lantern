import { useId } from "react";

interface LanternMarkProps {
  size?: number;
  className?: string;
}

/**
 * 宋韵折纸天灯（Neo-Song Minimalism · Direction F）官方品牌标识。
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
        <radialGradient id={haloId} cx="0.5" cy="0.49" r="0.38">
          <stop offset="0%" stopColor="#F9F5EB" stopOpacity="0.16" />
          <stop offset="65%" stopColor="#F9F5EB" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#F9F5EB" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={washiId} x1="32" y1="13" x2="32" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FCF8EE" />
          <stop offset="56%" stopColor="#F5E6CB" />
          <stop offset="100%" stopColor="#E7C29D" />
        </linearGradient>
        <radialGradient id={emberId} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#FFF5DF" />
          <stop offset="100%" stopColor="#E08B67" />
        </radialGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill={`url(#${skyId})`} />
      <circle cx="32" cy="31.5" r="24" fill={`url(#${haloId})`} />
      <path
        d="M24.2 14.2C27.2 13.3 36.8 13.3 39.8 14.2C43.8 15.6 47.2 19.6 47 26.2C46.8 33.4 44.2 41.2 41.2 47.6C39 50.2 25 50.2 22.8 47.6C19.8 41.2 17.2 33.4 17 26.2C16.8 19.6 20.2 15.6 24.2 14.2Z"
        fill={`url(#${washiId})`}
        stroke="#C97B63"
        strokeOpacity="0.48"
        strokeWidth="1.2"
      />
      <path
        d="M32 13.7V49.2M26.5 14C24.6 23.5 25 36.5 27.2 48.8M37.5 14C39.4 23.5 39 36.5 36.8 48.8"
        stroke="#C97B63"
        strokeOpacity="0.34"
        strokeWidth="1.05"
        strokeLinecap="round"
      />
      <path
        d="M17.5 26.4Q32 29.1 46.5 26.4M19.8 37.8Q32 40.3 44.2 37.8"
        stroke="#C97B63"
        strokeOpacity="0.26"
        strokeWidth="0.95"
        strokeLinecap="round"
      />
      <ellipse cx="32" cy="48.2" rx="8.6" ry="2.5" fill="#C97B63" fillOpacity="0.72" />
      <ellipse cx="32" cy="47.8" rx="4.2" ry="1.7" fill={`url(#${emberId})`} />
      <path
        d="M32 42.6C33.5 44.6 33.6 47.3 32 48.1C30.4 47.3 30.5 44.6 32 42.6Z"
        fill="#C97B63"
      />
      <circle cx="32" cy="46.2" r="1.15" fill="#FFF7E2" />
    </svg>
  );
}
