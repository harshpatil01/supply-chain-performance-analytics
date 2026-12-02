/**
 * Synthetic delivery-performance dataset. Every value is generated from a fixed seed, so the
 * same settings always produce the same rows. No real company, supplier, ERP or exam data.
 */
import { mulberry32, normalGenerator } from "./rng";

export const DATASET_SEED = 20260412;
export const N_ROWS = 400;

export type PredictorKey =
  | "orderVolume"
  | "orderFrequency"
  | "supplierCapacity"
  | "geographicDistance"
  | "supplierRating"
  | "inventoryAvailability"
  | "productionEfficiency"
  | "disruptionLevel"
  | "communicationEffectiveness";

type Latent = "scale" | "reliability" | "geography";

export interface PredictorDef {
  key: PredictorKey;
  label: string;
  csv: string;
  unit: string;
  definition: string;
  mean: number;
  sd: number;
  min: number;
  max: number;
  decimals: number;
  latent: Latent;
  /** Loading on the shared latent factor at full correlation strength. */
  loading: number;
  /** True effect on delivery performance, in score points per 1 nominal SD of the predictor. */
  trueEffect: number;
}

export const PREDICTORS: readonly PredictorDef[] = [
  {
    key: "orderVolume", label: "Order volume", csv: "order_volume_units", unit: "units / order",
    definition: "Average number of units per purchase order placed with the supplier.",
    mean: 520, sd: 140, min: 40, max: 1200, decimals: 0, latent: "scale", loading: 1, trueEffect: -1.2,
  },
  {
    key: "orderFrequency", label: "Order frequency", csv: "order_frequency_per_month", unit: "orders / month",
    definition: "Number of purchase orders placed with the supplier per month.",
    mean: 14, sd: 4, min: 1, max: 40, decimals: 1, latent: "scale", loading: 0.95, trueEffect: 0.6,
  },
  {
    key: "supplierCapacity", label: "Supplier capacity", csv: "supplier_capacity_units_per_week", unit: "units / week",
    definition: "Maximum weekly output the supplier can commit to this buyer.",
    mean: 5200, sd: 1100, min: 800, max: 12000, decimals: 0, latent: "scale", loading: 0.85, trueEffect: 1.6,
  },
  {
    key: "geographicDistance", label: "Geographic distance", csv: "geographic_distance_km", unit: "km",
    definition: "Road distance from supplier site to the receiving warehouse.",
    mean: 850, sd: 320, min: 20, max: 2600, decimals: 0, latent: "geography", loading: 1, trueEffect: -2.1,
  },
  {
    key: "supplierRating", label: "Supplier performance rating", csv: "supplier_rating_1_5", unit: "1–5 scale",
    definition: "Buyer's internal quarterly rating of the supplier (1 = poor, 5 = excellent), largely built from the supplier's own production metrics.",
    mean: 3.6, sd: 0.45, min: 1, max: 5, decimals: 2, latent: "reliability", loading: 1, trueEffect: 2.4,
  },
  {
    key: "inventoryAvailability", label: "Inventory availability", csv: "inventory_availability_pct", unit: "% of SKUs in stock",
    definition: "Share of ordered items the supplier holds in stock when the order arrives.",
    mean: 86, sd: 6, min: 40, max: 100, decimals: 1, latent: "reliability", loading: 0.85, trueEffect: 2.0,
  },
  {
    key: "productionEfficiency", label: "Production efficiency", csv: "production_efficiency_pct", unit: "% of planned output",
    definition: "Actual supplier output as a share of planned output for the period.",
    mean: 79, sd: 7, min: 40, max: 100, decimals: 1, latent: "reliability", loading: 0.95, trueEffect: 1.0,
  },
  {
    key: "disruptionLevel", label: "Disruption level", csv: "disruption_index_0_10", unit: "0–10 index",
    definition: "Composite index of weather, labour and transport disruption (0 = none, 10 = severe).",
    mean: 3.2, sd: 1.4, min: 0, max: 10, decimals: 1, latent: "reliability", loading: -0.85, trueEffect: -3.0,
  },
  {
    key: "communicationEffectiveness", label: "Communication effectiveness", csv: "communication_score_1_10", unit: "1–10 score",
    definition: "Buyer's rating of how quickly and clearly the supplier communicates changes.",
    mean: 6.6, sd: 1.3, min: 1, max: 10, decimals: 1, latent: "reliability", loading: 0.9, trueEffect: 1.1,
  },
];

export const OUTCOME = {
  label: "Delivery performance",
  csv: "delivery_performance_score",
  unit: "0–100 score",
  definition: "Share of orders delivered on time and in full, expressed as a 0–100 score (higher is better).",
  baseline: 70,
  /** Residual noise SD in score points at noise level 1. */
  noiseSdAtLevel1: 4,
  min: 0,
  max: 100,
} as const;

export const PREDICTOR_KEYS: PredictorKey[] = PREDICTORS.map((p) => p.key);

export function getPredictor(key: PredictorKey): PredictorDef {
  const def = PREDICTORS.find((p) => p.key === key);
  if (!def) throw new Error(`Unknown predictor ${key}`);
  return def;
}

/**
 * Overlap between one realistic predictor pair: the buyer's supplier rating is largely built from the
 * supplier's own production metrics, so the two measure much the same thing. "high" (the default)
 * blends a share of the rating's own draw into production efficiency's own draw; "low" leaves them
 * linked only through the shared reliability factor.
 */
export type OverlapLevel = "low" | "high";

export const OVERLAP_PAIR = { a: "supplierRating", b: "productionEfficiency" } as const satisfies Record<string, PredictorKey>;

/** Share of the rating's own draw blended into production efficiency's own draw. */
export const OVERLAP_BLEND: Record<OverlapLevel, number> = { low: 0, high: 0.8 };

export interface GenerationSettings {
  /** Multiplier on outcome noise SD (0.25 – 3). */
  noise: number;
  /** Shared-factor strength among predictors (0 – 0.98). */
  correlation: number;
  /** Extra overlap between supplier rating and production efficiency. */
  overlap: OverlapLevel;
}

export interface SyntheticRow extends Record<PredictorKey, number> {
  id: number;
  deliveryPerformance: number;
}

interface BaseDraws {
  latent: Record<Latent, number>[];
  own: number[][]; // [row][predictorIndex]
  outcome: number[];
}

let cachedBase: { seed: number; draws: BaseDraws } | null = null;

/** Raw standard-normal draws for the seed, drawn once in a fixed order and cached. */
function baseDraws(seed: number): BaseDraws {
  if (cachedBase && cachedBase.seed === seed) return cachedBase.draws;
  const normal = normalGenerator(mulberry32(seed));
  const latent: Record<Latent, number>[] = [];
  const own: number[][] = [];
  const outcome: number[] = [];
  for (let i = 0; i < N_ROWS; i++) {
    latent.push({ scale: normal(), reliability: normal(), geography: normal() });
    own.push(PREDICTORS.map(() => normal()));
    outcome.push(normal());
  }
  const draws = { latent, own, outcome };
  cachedBase = { seed, draws };
  return draws;
}

const round = (v: number, d: number) => {
  const f = 10 ** d;
  return Math.round(v * f) / f;
};
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Build the 400-row dataset. Predictor j (standardized) = a·L + sqrt(1 − a²)·e, where
 * a = correlation × loading, L is the shared latent factor and e is the predictor's own draw. With
 * overlap "high", production efficiency's e = b·e_rating + sqrt(1 − b²)·e_own (b = OVERLAP_BLEND).
 * Values are scaled to realistic units, clipped to plausible ranges and rounded. The outcome is
 * baseline + Σ trueEffect × standardized observed predictor + noise, clipped to 0–100.
 */
export function generateDataset(settings: GenerationSettings, seed = DATASET_SEED): SyntheticRow[] {
  const draws = baseDraws(seed);
  const corr = clamp(settings.correlation, 0, 0.98);
  const noiseSd = OUTCOME.noiseSdAtLevel1 * Math.max(0, settings.noise);
  const blend = OVERLAP_BLEND[settings.overlap];
  const ja = PREDICTORS.findIndex((p) => p.key === OVERLAP_PAIR.a);
  const jb = PREDICTORS.findIndex((p) => p.key === OVERLAP_PAIR.b);
  const rows: SyntheticRow[] = [];
  for (let i = 0; i < N_ROWS; i++) {
    const row = { id: i + 1 } as SyntheticRow;
    const own = draws.own[i]!;
    let signal = 0;
    PREDICTORS.forEach((p, j) => {
      const a = corr * p.loading;
      // Unit-variance blend keeps every predictor standardized before rescaling.
      const e = j === jb ? blend * own[ja]! + Math.sqrt(1 - blend * blend) * own[j]! : own[j]!;
      const zStd = a * draws.latent[i]![p.latent] + Math.sqrt(1 - a * a) * e;
      const value = round(clamp(p.mean + p.sd * zStd, p.min, p.max), p.decimals);
      row[p.key] = value;
      signal += p.trueEffect * ((value - p.mean) / p.sd);
    });
    row.deliveryPerformance = round(clamp(OUTCOME.baseline + signal + noiseSd * draws.outcome[i]!, OUTCOME.min, OUTCOME.max), 1);
    rows.push(row);
  }
  return rows;
}

export function datasetToCsv(rows: readonly SyntheticRow[]): string {
  const header = ["row_id", ...PREDICTORS.map((p) => p.csv), OUTCOME.csv].join(",");
  const lines = rows.map((r) => [r.id, ...PREDICTORS.map((p) => r[p.key]), r.deliveryPerformance].join(","));
  return [header, ...lines].join("\n") + "\n";
}
