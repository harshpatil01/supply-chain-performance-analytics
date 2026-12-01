/**
 * Orchestrates one full recomputation of the lab from the user's settings. Pure and
 * deterministic: identical settings always give identical results.
 */
import {
  DATASET_SEED,
  N_ROWS,
  PREDICTORS,
  PREDICTOR_KEYS,
  generateDataset,
  getPredictor,
  type PredictorKey,
  type SyntheticRow,
} from "./dataset";
import {
  computeVif,
  correlationMatrix,
  fitOls,
  pearson,
  simpleLine,
  type Column,
  type OlsResult,
  type VifResult,
} from "./stats";

export type StressTest = "none" | "duplicate" | "constant";

export interface LabSettings {
  noise: number;
  correlation: number;
  sampleSize: number;
  selected: PredictorKey[];
  stress: StressTest;
  scatterKey: PredictorKey;
  dropKey: string;
}

export const DEFAULT_SETTINGS: LabSettings = {
  noise: 1,
  correlation: 0.75,
  sampleSize: N_ROWS,
  selected: [...PREDICTOR_KEYS],
  stress: "none",
  scatterKey: "disruptionLevel",
  dropKey: "productionEfficiency",
};

export const STRESS_COLUMNS = {
  duplicate: { key: "orderVolumePallets", label: "Order volume in pallets (duplicate)" },
  constant: { key: "regionCode", label: "Region code (constant)" },
} as const;

export interface OutcomeCorrelation {
  key: string;
  label: string;
  r: number | null;
}

export interface ScatterData {
  key: PredictorKey;
  label: string;
  unit: string;
  points: { x: number; y: number }[];
  line: { slope: number; intercept: number } | null;
  r: number | null;
  xMin: number;
  xMax: number;
}

export interface ComparisonData {
  dropKey: string | null;
  dropLabel: string | null;
  baseline: { ols: OlsResult; vif: VifResult };
  reduced: { ols: OlsResult; vif: VifResult };
}

export interface LabResult {
  settings: LabSettings;
  seed: number;
  n: number;
  columns: { key: string; label: string }[];
  outcomeCorrelations: OutcomeCorrelation[];
  predictorCorrelation: (number | null)[][];
  vif: VifResult;
  ols: OlsResult;
  /** Known generating slope per raw unit for each synthetic predictor (null for stress columns). */
  generatingSlopes: Record<string, number | null>;
  scatter: ScatterData;
  comparison: ComparisonData;
  interpretation: string[];
}

export function buildColumns(rows: readonly SyntheticRow[], settings: LabSettings): Column[] {
  const ordered = PREDICTORS.filter((p) => settings.selected.includes(p.key));
  const cols: Column[] = ordered.map((p) => ({ key: p.key, label: p.label, values: rows.map((r) => r[p.key]) }));
  if (settings.stress === "duplicate") {
    cols.push({ ...STRESS_COLUMNS.duplicate, values: rows.map((r) => r.orderVolume / 40) });
  } else if (settings.stress === "constant") {
    cols.push({ ...STRESS_COLUMNS.constant, values: rows.map(() => 1) });
  }
  return cols;
}

export function computeLab(settings: LabSettings): LabResult {
  const n = Math.max(1, Math.min(N_ROWS, Math.round(settings.sampleSize)));
  const rows = generateDataset({ noise: settings.noise, correlation: settings.correlation }).slice(0, n);
  const y = rows.map((r) => r.deliveryPerformance);
  const columns = buildColumns(rows, settings);

  const outcomeCorrelations = columns.map((c) => ({ key: c.key, label: c.label, r: pearson(c.values, y) }));
  const vif = computeVif(columns);
  const ols = fitOls(columns, y);

  const generatingSlopes: Record<string, number | null> = {};
  for (const c of columns) {
    const def = PREDICTORS.find((p) => p.key === c.key);
    generatingSlopes[c.key] = def ? def.trueEffect / def.sd : null;
  }

  const scatterDef = getPredictor(settings.scatterKey);
  const xs = rows.map((r) => r[scatterDef.key]);
  const scatter: ScatterData = {
    key: scatterDef.key,
    label: scatterDef.label,
    unit: scatterDef.unit,
    points: rows.map((r) => ({ x: r[scatterDef.key], y: r.deliveryPerformance })),
    line: simpleLine(xs, y),
    r: pearson(xs, y),
    xMin: Math.min(...xs),
    xMax: Math.max(...xs),
  };

  const drop = columns.find((c) => c.key === settings.dropKey) ?? columns[columns.length - 1] ?? null;
  const reducedColumns = columns.filter((c) => c !== drop);
  const comparison: ComparisonData = {
    dropKey: drop?.key ?? null,
    dropLabel: drop?.label ?? null,
    baseline: { ols, vif },
    reduced: { ols: fitOls(reducedColumns, y), vif: computeVif(reducedColumns) },
  };

  const result: LabResult = {
    settings,
    seed: DATASET_SEED,
    n,
    columns: columns.map((c) => ({ key: c.key, label: c.label })),
    outcomeCorrelations,
    predictorCorrelation: correlationMatrix(columns),
    vif,
    ols,
    generatingSlopes,
    scatter,
    comparison,
    interpretation: [],
  };
  result.interpretation = interpret(result);
  return result;
}

const f2 = (v: number) => v.toFixed(2).replace("-", "−");
const lc = (label: string) => label.charAt(0).toLowerCase() + label.slice(1);
const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

export function strengthWord(r: number): string {
  const a = Math.abs(r);
  if (a < 0.1) return "negligible";
  if (a < 0.3) return "weak";
  if (a < 0.5) return "moderate";
  return "strong";
}

export function maxVif(vif: VifResult): { label: string; vif: number } | null {
  if (!vif.ok || !vif.entries.length) return null;
  return vif.entries.reduce((a, b) => (b.vif > a.vif ? b : a));
}

/** The outcome correlation with the largest absolute r, or null when none is defined. */
export function strongestCorrelation(correlations: readonly OutcomeCorrelation[]): (OutcomeCorrelation & { r: number }) | null {
  let best: (OutcomeCorrelation & { r: number }) | null = null;
  for (const c of correlations) {
    if (c.r !== null && (best === null || Math.abs(c.r) > Math.abs(best.r))) best = { ...c, r: c.r };
  }
  return best;
}

/** Plain-language read-out of the current results. */
export function interpret(res: LabResult): string[] {
  const out: string[] = [];
  const s = res.settings;
  out.push(
    `These results come from ${res.n} synthetic observations (noise level ${s.noise.toFixed(2)}, predictor correlation strength ${s.correlation.toFixed(2)}). They illustrate the methods, not the performance of any real supplier or company.`,
  );

  const valid = res.outcomeCorrelations.filter((c): c is OutcomeCorrelation & { r: number } => c.r !== null);
  if (valid.length) {
    const pos = valid.reduce((a, b) => (b.r > a.r ? b : a));
    const neg = valid.reduce((a, b) => (b.r < a.r ? b : a));
    const parts: string[] = [];
    if (pos.r > 0) parts.push(`${pos.label} has the strongest positive linear association with delivery performance (r = ${f2(pos.r)}, ${strengthWord(pos.r)})`);
    if (neg.r < 0) parts.push(`${lc(neg.label)} the strongest negative (r = ${f2(neg.r)}, ${strengthWord(neg.r)})`);
    if (parts.length) out.push(`${parts.join("; ")}. Correlation describes association, not cause.`);
  } else if (res.columns.length === 0) {
    out.push("No predictors are selected, so there are no correlations to report.");
  }

  const ols = res.ols;
  if (!ols.ok) {
    out.push(`Regression not fitted: ${ols.message}`);
  } else {
    out.push(
      `With ${ols.k} predictor${ols.k === 1 ? "" : "s"}, the OLS model explains ${pct(ols.rSquared)} of the variance in delivery performance (adjusted R² = ${f2(ols.adjustedRSquared)}; residual standard error ${ols.residuals.residualStandardError.toFixed(2)} points).`,
    );
    const positive = ols.coefficients.filter((c) => c.estimate > 0).map((c) => lc(c.label));
    const negative = ols.coefficients.filter((c) => c.estimate < 0).map((c) => lc(c.label));
    const sentences: string[] = [];
    if (positive.length) sentences.push(`higher ${positive.join(", ")} ${positive.length === 1 ? "is" : "are"} associated with higher delivery performance`);
    if (negative.length) sentences.push(`higher ${negative.join(", ")} ${negative.length === 1 ? "is" : "are"} associated with lower delivery performance`);
    if (sentences.length) out.push(`Holding the other selected predictors constant, ${sentences.join(", while ")}.`);
    const largest = ols.coefficients.reduce((a, b) => (Math.abs(b.standardized) > Math.abs(a.standardized) ? b : a));
    out.push(`The largest standardized coefficient belongs to ${lc(largest.label)} (β = ${f2(largest.standardized)} outcome SDs per predictor SD).`);
    const uncertain = ols.coefficients.filter((c) => c.ciLow <= 0 && c.ciHigh >= 0).map((c) => lc(c.label));
    if (uncertain.length) {
      out.push(`For ${uncertain.join(", ")}, the 95% confidence interval includes zero, so the direction is not well determined in this synthetic sample.`);
    }
    const flips = ols.coefficients.filter((c) => {
      const r = res.outcomeCorrelations.find((o) => o.key === c.key)?.r;
      return r != null && Math.abs(r) > 0.05 && Math.sign(r) !== Math.sign(c.estimate);
    });
    if (flips.length) {
      out.push(`${flips.map((c) => c.label).join(", ")} ${flips.length === 1 ? "has" : "have"} a coefficient sign opposite to ${flips.length === 1 ? "its" : "their"} simple correlation — a common sign of overlapping predictors.`);
    }
  }

  const top = maxVif(res.vif);
  if (top && res.columns.length > 1) {
    const flag = top.vif >= 10 ? "above both common screening guides (5 and 10)" : top.vif >= 5 ? "above the looser guide of 5 but below 10" : "below the common screening guides of 5 and 10";
    out.push(`The highest VIF is ${top.vif.toFixed(2)} for ${lc(top.label)}, ${flag}. These guides prompt a closer look; they are not pass/fail rules.`);
  } else if (!res.vif.ok && res.vif.kind === "singular") {
    out.push(res.vif.message);
  }

  const cmp = res.comparison;
  if (cmp.dropLabel && cmp.baseline.ols.ok && cmp.reduced.ols.ok) {
    const b = cmp.baseline.ols;
    const r = cmp.reduced.ols;
    const bv = maxVif(cmp.baseline.vif);
    const rv = maxVif(cmp.reduced.vif);
    const vifPart = bv && rv && r.k > 1 ? ` and the highest VIF from ${bv.vif.toFixed(2)} to ${rv.vif.toFixed(2)}` : "";
    out.push(
      `Removing ${lc(cmp.dropLabel)} moves R² from ${f2(b.rSquared)} to ${f2(r.rSquared)}, adjusted R² from ${f2(b.adjustedRSquared)} to ${f2(r.adjustedRSquared)}${vifPart}. Neither model is declared "best"; the trade-off depends on the question being asked.`,
    );
  }
  return out;
}
