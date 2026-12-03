import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

export function SchoolBenchMark({ size = 28, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <rect x="3" y="4" width="26" height="24" rx="4" stroke="currentColor" strokeWidth="2.2" />
      <rect x="8" y="9" width="10" height="10" rx="1.5" stroke="currentColor" strokeWidth="2" />
      <path d="M11 12H15V16H11V12Z" fill="currentColor" />
      <path d="M22 9V23M25 9V17M8 23H18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function CpuChipIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect x="6" y="6" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.9" />
      <rect x="9.5" y="9.5" width="5" height="5" rx="0.8" fill="currentColor" />
      <path
        d="M9 2V6M15 2V6M9 18V22M15 18V22M2 9H6M2 15H6M18 9H22M18 15H22"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PowerBoltIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.9" />
      <path d="M13 8.5L9.5 13H12.5L11 16.5L14.5 12H11.5L13 8.5Z" fill="currentColor" />
    </svg>
  );
}

export function TrophyRankIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="M7 4H17V10C17 12.76 14.76 15 12 15C9.24 15 7 12.76 7 10V4Z" stroke="currentColor" strokeWidth="1.9" />
      <path d="M7 6H4V9C4 10.65 5.35 12 7 12M17 6H20V9C20 10.65 18.65 12 17 12" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M12 15V19M8.5 20H15.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function CheckCircleIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.8" />
      <path d="M6.5 10.2L8.9 12.6L13.8 7.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function AlertIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path d="M10 3L18 17H2L10 3Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M10 8V12M10 14.5V15" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

export function SoundWaveIcon({ muted = false, size = 18, ...props }: IconProps & { muted?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path d="M3 8H6.5L11 4.5V15.5L6.5 12H3V8Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      {muted ? (
        <path d="M14 7.5L18 12.5M18 7.5L14 12.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      ) : (
        <path d="M14 7.2C15.2 8.4 15.2 11.6 14 12.8M16.4 5.2C18.4 7.4 18.4 12.6 16.4 14.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      )}
    </svg>
  );
}
