/** Waxing moon: the illuminated fraction follows completed / total sessions. */
export function moonFraction(done: number, total: number): number {
  if (!Number.isFinite(done) || !Number.isFinite(total) || total <= 0) return 0;
  return Math.max(0, Math.min(1, done / total));
}

export function moonLitPath(fraction: number): string {
  const p = Math.max(0, Math.min(1, fraction));
  if (p === 0) return "";
  if (p === 1) return "M 32 4 A 28 28 0 1 1 32 60 A 28 28 0 1 1 32 4 Z";
  const radius = Math.abs(1 - 2 * p) * 28;
  return `M 32 4 A 28 28 0 0 1 32 60 ${radius < 0.0001 ? "L 32 4" : `A ${radius} 28 0 0 ${p < 0.5 ? 0 : 1} 32 4`} Z`;
}