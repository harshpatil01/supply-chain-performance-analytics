const MINUS = "−";

export function num(v: number | null | undefined, digits = 2): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "—";
  let s = Math.abs(v) >= 1e5 ? v.toExponential(2) : v.toFixed(digits);
  if (Number(s) === 0) s = s.replace("-", "");
  return s.startsWith("-") ? MINUS + s.slice(1) : s;
}

/** Format a coefficient with enough significant digits for small per-unit slopes. */
export function coef(v: number): string {
  if (!Number.isFinite(v)) return "—";
  const a = Math.abs(v);
  if (a !== 0 && a < 0.001) return num(v, 6);
  if (a < 0.1) return num(v, 4);
  return num(v, 3);
}

export function signed(v: number | null | undefined, digits = 2): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "—";
  return v > 0 ? `+${num(v, digits)}` : num(v, digits);
}

export function pValue(p: number): string {
  if (!Number.isFinite(p)) return "—";
  if (p < 0.001) return "< 0.001";
  return p.toFixed(3);
}

export const SHORT_LABELS: Record<string, string> = {
  orderVolume: "Volume",
  orderFrequency: "Frequency",
  supplierCapacity: "Capacity",
  geographicDistance: "Distance",
  supplierRating: "Rating",
  inventoryAvailability: "Inventory",
  productionEfficiency: "Efficiency",
  disruptionLevel: "Disruption",
  communicationEffectiveness: "Comms",
  orderVolumePallets: "Pallets (dup.)",
  regionCode: "Region (const.)",
};

export const shortLabel = (key: string, fallback: string) => SHORT_LABELS[key] ?? fallback;

/** Background for a correlation cell: teal for positive, coral for negative, intensity = |r|. */
export function correlationFill(r: number | null): string {
  if (r === null) return "var(--muted)";
  const pct = Math.round(Math.min(1, Math.abs(r)) * 80);
  const tone = r >= 0 ? "var(--positive)" : "var(--negative)";
  return `color-mix(in oklab, ${tone} ${pct}%, var(--card))`;
}
