/**
 * Core statistics: descriptive measures, Pearson correlation, matrix inversion with
 * singularity detection, OLS multiple regression with classical standard errors, and VIF.
 * Pure functions with no randomness. Verified against NumPy/SciPy in src/test/stats.test.ts.
 */
import { fUpperP, tQuantile, tTwoSidedP } from "./distributions";

export interface Column {
  key: string;
  label: string;
  values: number[];
}

/** Relative variance below this counts as "zero variance" (constant column). */
const ZERO_VARIANCE_REL = 1e-12;
/** Pivot below this, on a correlation matrix with unit diagonal, means singular. */
const SINGULAR_PIVOT = 1e-10;
/** VIF above this is treated as numerically singular (perfect collinearity). */
const NUMERIC_SINGULAR_VIF = 1e8;

export function mean(xs: readonly number[]): number {
  let s = 0;
  for (const x of xs) s += x;
  return xs.length ? s / xs.length : NaN;
}

/** Sample variance (n - 1 denominator). */
export function variance(xs: readonly number[]): number {
  const n = xs.length;
  if (n < 2) return NaN;
  const m = mean(xs);
  let s = 0;
  for (const x of xs) s += (x - m) * (x - m);
  return s / (n - 1);
}

export function sd(xs: readonly number[]): number {
  return Math.sqrt(variance(xs));
}

export function hasZeroVariance(xs: readonly number[]): boolean {
  if (xs.length < 2) return true;
  const v = variance(xs);
  const m = mean(xs);
  const scale = Math.max(1, m * m);
  return !(v > ZERO_VARIANCE_REL * scale);
}

/** Pearson r, or null when undefined (fewer than 2 points or a constant variable). */
export function pearson(x: readonly number[], y: readonly number[]): number | null {
  const n = Math.min(x.length, y.length);
  if (n < 2) return null;
  if (hasZeroVariance(x.slice(0, n)) || hasZeroVariance(y.slice(0, n))) return null;
  const mx = mean(x.slice(0, n));
  const my = mean(y.slice(0, n));
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = (x[i] ?? 0) - mx;
    const dy = (y[i] ?? 0) - my;
    sxy += dx * dy;
    sxx += dx * dx;
    syy += dy * dy;
  }
  const r = sxy / Math.sqrt(sxx * syy);
  return Math.max(-1, Math.min(1, r));
}

/** Quantile with linear interpolation (Hyndman & Fan type 7, NumPy default). */
export function quantile(xs: readonly number[], q: number): number {
  if (!xs.length) return NaN;
  const sorted = [...xs].sort((a, b) => a - b);
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  const a = sorted[lo] ?? NaN;
  const b = sorted[hi] ?? NaN;
  return a + (b - a) * (pos - lo);
}

export function correlationMatrix(columns: readonly Column[]): (number | null)[][] {
  return columns.map((a, i) =>
    columns.map((b, j) => (i === j ? (hasZeroVariance(a.values) ? null : 1) : pearson(a.values, b.values))),
  );
}

/** Gauss–Jordan inverse with partial pivoting. Returns null when singular. */
export function invert(matrix: readonly (readonly number[])[], pivotTol = SINGULAR_PIVOT): number[][] | null {
  const n = matrix.length;
  const a = matrix.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
  for (let col = 0; col < n; col++) {
    let best = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(a[r]![col]!) > Math.abs(a[best]![col]!)) best = r;
    }
    if (!(Math.abs(a[best]![col]!) > pivotTol)) return null;
    [a[col], a[best]] = [a[best]!, a[col]!];
    const pivotRow = a[col]!;
    const p = pivotRow[col]!;
    for (let k = 0; k < 2 * n; k++) pivotRow[k] = pivotRow[k]! / p;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const row = a[r]!;
      const f = row[col]!;
      if (f === 0) continue;
      for (let k = 0; k < 2 * n; k++) row[k] = row[k]! - f * pivotRow[k]!;
    }
  }
  return a.map((row) => row.slice(n));
}

export type FitFailure =
  | { ok: false; kind: "no-predictors"; message: string }
  | { ok: false; kind: "too-few-observations"; message: string }
  | { ok: false; kind: "zero-variance"; message: string; keys: string[] }
  | { ok: false; kind: "outcome-constant"; message: string }
  | { ok: false; kind: "singular"; message: string; pairs: [string, string][] };

export interface CoefficientEstimate {
  key: string;
  label: string;
  estimate: number;
  standardError: number;
  tStatistic: number;
  pValue: number;
  ciLow: number;
  ciHigh: number;
  /** Change in outcome SDs per one predictor SD (beta weight). */
  standardized: number;
}

export interface ResidualSummary {
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  mean: number;
  residualStandardError: number;
}

export interface OlsSuccess {
  ok: true;
  n: number;
  k: number;
  dfResidual: number;
  intercept: Omit<CoefficientEstimate, "key" | "label" | "standardized">;
  coefficients: CoefficientEstimate[];
  rSquared: number;
  adjustedRSquared: number;
  fStatistic: number;
  fPValue: number;
  residuals: ResidualSummary;
  vif: VifEntry[];
}

export type OlsResult = OlsSuccess | FitFailure;

export interface VifEntry {
  key: string;
  label: string;
  vif: number;
}

export type VifResult = { ok: true; entries: VifEntry[] } | FitFailure;

/** Find predictor pairs with |r| ≈ 1, to explain a singular matrix in plain words. */
function nearPerfectPairs(columns: readonly Column[]): [string, string][] {
  const pairs: [string, string][] = [];
  for (let i = 0; i < columns.length; i++) {
    for (let j = i + 1; j < columns.length; j++) {
      const r = pearson(columns[i]!.values, columns[j]!.values);
      if (r !== null && Math.abs(r) > 0.999999) pairs.push([columns[i]!.label, columns[j]!.label]);
    }
  }
  return pairs;
}

function singularFailure(columns: readonly Column[]): FitFailure {
  const pairs = nearPerfectPairs(columns);
  const detail = pairs.length
    ? ` ${pairs.map(([a, b]) => `“${a}” and “${b}”`).join("; ")} move in perfect lockstep.`
    : " At least one predictor is an exact linear combination of the others.";
  return {
    ok: false,
    kind: "singular",
    pairs,
    message: `The predictor correlation matrix is singular, so unique coefficients and VIFs cannot be computed.${detail} Deselect one of the redundant predictors.`,
  };
}

interface Prepared {
  n: number;
  k: number;
  means: number[];
  sds: number[];
  z: number[][]; // standardized columns
  rInv: number[][];
}

function prepare(columns: readonly Column[], minRows: number): Prepared | FitFailure {
  const k = columns.length;
  if (k === 0) {
    return { ok: false, kind: "no-predictors", message: "No predictors are selected. Select at least one predictor to fit a model." };
  }
  const n = columns[0]!.values.length;
  if (n < minRows) {
    return {
      ok: false,
      kind: "too-few-observations",
      message: `Too few observations: ${n} rows for ${k} predictor${k === 1 ? "" : "s"}. This needs at least ${minRows} rows (predictors + 2) so residual degrees of freedom stay positive. Increase the sample size or select fewer predictors.`,
    };
  }
  const zeroVar = columns.filter((c) => hasZeroVariance(c.values));
  if (zeroVar.length) {
    return {
      ok: false,
      kind: "zero-variance",
      keys: zeroVar.map((c) => c.key),
      message: `${zeroVar.map((c) => `“${c.label}”`).join(", ")} ${zeroVar.length === 1 ? "has" : "have"} zero variance (the same value in every row), so ${zeroVar.length === 1 ? "its" : "their"} effect cannot be estimated. Deselect ${zeroVar.length === 1 ? "it" : "them"} to continue.`,
    };
  }
  const means = columns.map((c) => mean(c.values));
  const sds = columns.map((c) => sd(c.values));
  const z = columns.map((c, j) => c.values.map((v) => (v - means[j]!) / sds[j]!));
  const r = z.map((a) => z.map((b) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += a[i]! * b[i]!;
    return s / (n - 1);
  }));
  const rInv = invert(r);
  if (!rInv || rInv.some((row, j) => !(row[j]! < NUMERIC_SINGULAR_VIF) || !(row[j]! > 0))) {
    return singularFailure(columns);
  }
  return { n, k, means, sds, z, rInv };
}

/** Variance inflation factors: diagonal of the inverse predictor correlation matrix. */
export function computeVif(columns: readonly Column[]): VifResult {
  const prepared = prepare(columns, columns.length + 1);
  if ("ok" in prepared) return prepared;
  return {
    ok: true,
    entries: columns.map((c, j) => ({ key: c.key, label: c.label, vif: prepared.rInv[j]![j]! })),
  };
}

/** Ordinary least squares with an intercept and classical (homoskedastic) standard errors. */
export function fitOls(columns: readonly Column[], y: readonly number[]): OlsResult {
  const prepared = prepare(columns, columns.length + 2);
  if ("ok" in prepared) return prepared;
  const { n, k, means, sds, z, rInv } = prepared;
  if (y.length !== n) throw new Error("Outcome length must match predictor length");
  if (hasZeroVariance(y)) {
    return { ok: false, kind: "outcome-constant", message: "Delivery performance is constant in this sample, so there is no variation to explain." };
  }
  const my = mean(y);
  const sdy = sd(y);
  // z'y / (n - 1)
  const zy = z.map((col) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += col[i]! * (y[i]! - my);
    return s / (n - 1);
  });
  const bz = rInv.map((row) => row.reduce((s, v, j) => s + v * zy[j]!, 0));
  const beta = bz.map((b, j) => b / sds[j]!);
  const intercept = my - beta.reduce((s, b, j) => s + b * means[j]!, 0);

  const residuals: number[] = new Array(n);
  let sse = 0;
  let sst = 0;
  for (let i = 0; i < n; i++) {
    let fit = intercept;
    for (let j = 0; j < k; j++) fit += beta[j]! * columns[j]!.values[i]!;
    const e = y[i]! - fit;
    residuals[i] = e;
    sse += e * e;
    sst += (y[i]! - my) * (y[i]! - my);
  }
  const dfResidual = n - k - 1;
  const sigma2 = sse / dfResidual;
  const rSquared = 1 - sse / sst;
  const adjustedRSquared = 1 - ((1 - rSquared) * (n - 1)) / dfResidual;
  const tCrit = tQuantile(0.975, dfResidual);

  // Cov(beta) = sigma2 * D^-1 Rinv D^-1 / (n - 1)
  const cov = rInv.map((row, a) => row.map((v, b) => (sigma2 * v) / ((n - 1) * sds[a]! * sds[b]!)));
  let interceptVar = sigma2 / n;
  for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) interceptVar += means[a]! * means[b]! * cov[a]![b]!;

  const make = (estimate: number, variance_: number) => {
    const standardError = Math.sqrt(variance_);
    const tStatistic = estimate / standardError;
    return {
      estimate,
      standardError,
      tStatistic,
      pValue: tTwoSidedP(tStatistic, dfResidual),
      ciLow: estimate - tCrit * standardError,
      ciHigh: estimate + tCrit * standardError,
    };
  };

  const ssr = sst - sse;
  const fStatistic = ssr / k / sigma2;

  return {
    ok: true,
    n,
    k,
    dfResidual,
    intercept: make(intercept, interceptVar),
    coefficients: columns.map((c, j) => ({
      key: c.key,
      label: c.label,
      ...make(beta[j]!, cov[j]![j]!),
      standardized: (beta[j]! * sds[j]!) / sdy,
    })),
    rSquared,
    adjustedRSquared,
    fStatistic,
    fPValue: fUpperP(fStatistic, k, dfResidual),
    residuals: {
      min: Math.min(...residuals),
      q1: quantile(residuals, 0.25),
      median: quantile(residuals, 0.5),
      q3: quantile(residuals, 0.75),
      max: Math.max(...residuals),
      mean: mean(residuals),
      residualStandardError: Math.sqrt(sigma2),
    },
    vif: columns.map((c, j) => ({ key: c.key, label: c.label, vif: rInv[j]![j]! })),
  };
}

/** Simple least-squares line for a scatterplot. Null when x is constant. */
export function simpleLine(x: readonly number[], y: readonly number[]): { slope: number; intercept: number } | null {
  if (x.length < 2 || hasZeroVariance(x)) return null;
  const mx = mean(x);
  const my = mean(y);
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < x.length; i++) {
    sxy += (x[i]! - mx) * (y[i]! - my);
    sxx += (x[i]! - mx) * (x[i]! - mx);
  }
  const slope = sxy / sxx;
  return { slope, intercept: my - slope * mx };
}
