import React from "react";

// The engraved line-work found on banknotes, share certificates and payslips.
// ZenHR's one ornament: it marks pay and first impressions, always in the tenant's
// own colour (stroke is currentColor), never behind working data.

const ring = (curves: number, petals: number, depth: number, points: number) =>
  Array.from({ length: curves }, (_, k) => {
    const phase = (k / curves) * Math.PI * 2;
    const at = (i: number) => {
      const t = (i / points) * Math.PI * 2;
      const r = 100 * (1 - depth + depth * Math.sin(petals * t + phase));
      return `${(100 + r * Math.cos(t)).toFixed(1)} ${(100 + r * Math.sin(t)).toFixed(1)}`;
    };
    return `M${Array.from({ length: points }, (_, i) => at(i)).join("L")}Z`;
  }).join("");

const band = (curves: number) =>
  Array.from({ length: curves }, (_, k) => {
    const phase = (k / curves) * Math.PI * 2;
    const at = (i: number) => {
      const x = i * 8;
      const swell = 0.45 + 0.55 * Math.sin((x / 1200) * Math.PI);
      const y = 100 + 92 * swell * Math.sin(x / 95 + phase) * Math.cos(x / 310 + phase / 2);
      return `${x} ${y.toFixed(1)}`;
    };
    return `M${Array.from({ length: 151 }, (_, i) => at(i)).join("L")}`;
  }).join("");

const ROSETTE = ring(10, 12, 0.24, 240);
const SEAL = ring(6, 9, 0.16, 150);
const BAND = band(18);

/** Round engraving. `seal` is the light version used behind an empty-state icon. */
export const Rosette: React.FC<{ className?: string; seal?: boolean }> = ({ className = "", seal }) => (
  <svg viewBox="-2 -2 204 204" fill="none" stroke="currentColor" aria-hidden="true" className={className}>
    <path d={seal ? SEAL : ROSETTE} strokeWidth={seal ? 1 : 0.6} vectorEffect="non-scaling-stroke" />
  </svg>
);

/** Wide engraving, stretched across the foot of a panel. */
export const EngravedBand: React.FC<{ className?: string }> = ({ className = "" }) => (
  <svg viewBox="0 0 1200 200" preserveAspectRatio="none" fill="none" stroke="currentColor" aria-hidden="true" className={className}>
    <path d={BAND} strokeWidth={0.75} vectorEffect="non-scaling-stroke" />
  </svg>
);
