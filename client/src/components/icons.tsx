/**
 * Non-lucide inline SVGs used by the live site (verbatim paths, docs/_spec/01-global.md §2.4).
 * OWNER: Public-frontend dev.
 */
import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement>;

const LOTUS_PATHS = [
  'M50 20C50 20 55 35 50 50C45 35 50 20 50 20Z',
  'M50 50C50 50 35 45 30 30C45 35 50 50 50 50Z',
  'M50 50C50 50 65 45 70 30C55 35 50 50 50 50Z',
  'M50 50C50 50 25 55 15 45C30 50 50 50 50 50Z',
  'M50 50C50 50 75 55 85 45C70 50 50 50 50 50Z',
];

/** 5-petal lotus; `circle` adds the centre dot (fill/opacity vary per instance). */
export function Lotus({
  fill = '#3E4939',
  circle,
  ...props
}: P & { fill?: string; circle?: { fill: string; opacity: string } }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      {LOTUS_PATHS.map((d) => (
        <path key={d} d={d} fill={fill} />
      ))}
      {circle && <circle cx="50" cy="50" r="8" fill={circle.fill} opacity={circle.opacity} />}
    </svg>
  );
}

/** "Big lotus" (Home schedule). */
export function BigLotus(props: P) {
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M50 15C50 15 56 32 50 50C44 32 50 15 50 15Z" fill="#3E4939" />
      <path d="M50 50C50 50 32 44 26 26C44 32 50 50 50 50Z" fill="#3E4939" />
      <path d="M50 50C50 50 68 44 74 26C56 32 50 50 50 50Z" fill="#3E4939" />
      <path d="M50 50C50 50 20 58 8 46C26 52 50 50 50 50Z" fill="#3E4939" />
      <path d="M50 50C50 50 80 58 92 46C74 52 50 50 50 50Z" fill="#3E4939" />
      <circle cx="50" cy="50" r="10" fill="#B8A47E" opacity="0.5" />
      <circle cx="50" cy="50" r="16" stroke="#3E4939" strokeWidth="0.5" opacity="0.3" />
    </svg>
  );
}

/** 3-petal sage lotus (Home authentic section). */
export function ThreePetalLotus(props: P) {
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M50 15C50 15 58 35 50 55C42 35 50 15 50 15Z" fill="#7A8B6E" />
      <path d="M50 55C50 55 30 48 22 28C38 38 50 55 50 55Z" fill="#7A8B6E" />
      <path d="M50 55C50 55 70 48 78 28C62 38 50 55 50 55Z" fill="#7A8B6E" />
      <circle cx="50" cy="55" r="10" fill="#B8A47E" opacity="0.4" />
    </svg>
  );
}

/** 4 concentric rings. */
export function Rings(props: P) {
  return (
    <svg viewBox="0 0 200 200" {...props}>
      {[90, 70, 50, 30].map((r) => (
        <circle key={r} cx="100" cy="100" r={r} stroke="#3E4939" strokeWidth="0.5" fill="none" />
      ))}
    </svg>
  );
}

/** Organic blob (ContactSection). */
export function Blob(props: P) {
  return (
    <svg viewBox="0 0 200 200" {...props}>
      <path
        fill="#3E4939"
        d="M44.5,-76.3C57.9,-68.5,69.1,-56.6,77.3,-42.8C85.5,-29,90.7,-13.3,89.5,1.7C88.3,16.7,80.7,30.9,71.2,43.5C61.7,56.1,50.3,67.1,36.9,74.2C23.5,81.3,8.1,84.5,-6.7,83.1C-21.5,81.7,-35.7,75.7,-48.2,67.1C-60.7,58.5,-71.5,47.3,-78.3,33.9C-85.1,20.5,-88,5,-85.9,-9.3C-83.8,-23.6,-76.7,-36.7,-66.5,-47.5C-56.3,-58.3,-43,-66.8,-29.2,-74.3C-15.4,-81.8,-1.1,-88.3,12.8,-87.5C26.7,-86.7,31.1,-84.1,44.5,-76.3Z"
        transform="translate(100 100)"
      />
    </svg>
  );
}

/** Stroke Instagram glyph (non-lucide). */
export function InstagramGlyph({ size, stroke = 'white', ...props }: P & { size: number; stroke?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={stroke}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

/** "↗" arrow (round arrow links, IG tiles). */
export function ArrowUpRight({ size, ...props }: P & { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M7 17L17 7M17 7H7M17 7V17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Check glyph (founder badge / schedule avatar). */
export function CheckGlyph({ size, stroke, strokeWidth }: { size: number; stroke: string; strokeWidth: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M20 6L9 17L4 12" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
