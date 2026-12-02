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
  type OverlapLevel,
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
  type VifEntry,
  type VifResult,
} from "./stats";

export type StressTest = "none" | "duplicate" | "constant";

export interface LabSettings {
  noise: number;
  correlation: number;
  overlap: OverlapLevel;
  sampleSize: number;
  selected: PredictorKey[];
  stress: StressTest;
  scatterKey: PredictorKey;
  dropKey: string;
}

export const DEFAULT_SETTINGS: LabSettings = {
  noise: 1,
  correlation: 0.75,
  overlap: "high",
  sampleSize: N_ROWS,
  selected: [...PREDICTOR_KEYS],
  stress: "none",
  scatterKey: "disruptionLevel",
  dropKey: "supplierRating",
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
  /** Plain-English "What this means" read-out of the baseline regression. */
  regressionSummary: string[];
  /** Plain-English "What this means" read-out of the baseline vs reduced refit. */
  refitSummary: string[];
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
  const rows = generateDataset({ noise: settings.noise, correlation: settings.correlation, overlap: settings.overlap }).slice(0, n);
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
    regressionSummary: [],
    refitSummary: [],
  };
  result.interpretation = interpret(result);
  result.regressionSummary = explainRegression(result);
  result.refitSummary = explainRefit(result);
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

export function maxVif(vif: VifResult): VifEntry | null {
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
    `These results come from ${res.n} observations (noise level ${s.noise.toFixed(2)}, predictor correlation strength ${s.correlation.toFixed(2)}, ${s.overlap} rating–efficiency overlap).`,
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
      out.push(`For ${uncertain.join(", ")}, the 95% confidence interval includes zero, so the direction is not well determined in this sample.`);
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
      `Removing ${lc(cmp.dropLabel)} moves R² from ${f2(b.rSquared)} to ${f2(r.rSquared)}, adjusted R² from ${f2(b.adjustedRSquared)} to ${f2(r.adjustedRSquared)}${vifPart}.`,
    );
  }
  return out;
}

/** Significance threshold used by the plain-English summaries. */
export const ALPHA = 0.05;

const fp = (p: number) => (p < 0.001 ? "p < 0.001" : `p = ${p.toFixed(3)}`);
/** Coefficient with enough significant digits for small per-unit slopes. */
const fc = (v: number) => {
  const a = Math.abs(v);
  const s = a !== 0 && a < 0.001 ? v.toFixed(6) : a < 0.1 ? v.toFixed(4) : v.toFixed(3);
  return s.replace("-", "−");
};
const listJoin = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** "What this means" for the baseline regression: fit, the strongest drivers and what is not pinned down. */
export function explainRegression(res: LabResult): string[] {
  const ols = res.ols;
  if (!ols.ok) return [`No regression to interpret yet: ${ols.message}`];
  const out: string[] = [];
  out.push(
    `The ${ols.k} selected factor${ols.k === 1 ? "" : "s"} explain about ${Math.round(ols.rSquared * 100)}% of the variation in delivery scores (R² ${ols.rSquared.toFixed(3)}); a typical prediction misses by about ${ols.residuals.residualStandardError.toFixed(1)} points.`,
  );
  const significant = ols.coefficients.filter((c) => c.pValue < ALPHA);
  const ranked = [...significant].sort((a, b) => Math.abs(b.standardized) - Math.abs(a.standardized)).slice(0, 3);
  if (ranked.length) {
    const parts = ranked.map((c) => `${lc(c.label)} (${c.estimate > 0 ? "higher is better" : "higher is worse"}, β ${f2(c.standardized)})`);
    out.push(`The factors that matter most, by standardized effect, are ${listJoin(parts)}.`);
  }
  const vifByKey = new Map(res.vif.ok ? res.vif.entries.map((e) => [e.key, e.vif]) : []);
  const unclear = ols.coefficients.filter((c) => c.pValue >= ALPHA);
  if (!unclear.length) {
    out.push(`Every selected factor is statistically distinguishable from zero at the ${ALPHA * 100}% level.`);
  } else {
    for (const c of unclear.slice(0, 2)) {
      const v = vifByKey.get(c.key);
      const truth = res.generatingSlopes[c.key];
      const built = truth != null && truth !== 0 ? " even though the simulation gives it a real effect" : "";
      const why =
        v !== undefined && v >= 5
          ? ` Its VIF is ${v.toFixed(2)}: it overlaps so much with other factors that the model cannot separate its effect, which inflates its standard error.`
          : "";
      out.push(`${c.label} is not statistically distinguishable from zero (${fp(c.pValue)})${built}.${why}`);
    }
    if (unclear.length > 2) out.push(`${unclear.length - 2} more factor${unclear.length - 2 === 1 ? " is" : "s are"} also not distinguishable from zero.`);
  }
  return out;
}

/** "What this means" for the refit: what removing one predictor did to fit, VIF and the coefficients left behind. */
export function explainRefit(res: LabResult): string[] {
  const cmp = res.comparison;
  const b = cmp.baseline.ols;
  const r = cmp.reduced.ols;
  if (!cmp.dropKey || !cmp.dropLabel) return ["Select predictors to compare a baseline and a reduced model."];
  if (!b.ok && r.ok) return [`The full model cannot be fitted, but removing ${lc(cmp.dropLabel)} makes it estimable again: ${b.message}`];
  if (!b.ok) return [`The comparison cannot be made: ${b.message}`];
  if (!r.ok) return [`The reduced model cannot be fitted: ${r.message}`];

  const out: string[] = [];
  const dropped = lc(cmp.dropLabel);
  const baseVif = cmp.baseline.vif.ok ? cmp.baseline.vif.entries : [];
  const droppedVif = baseVif.find((e) => e.key === cmp.dropKey)?.vif;
  const dR2 = r.rSquared - b.rSquared;
  const cost = Math.abs(dR2) < 0.02 ? "costs very little fit" : Math.abs(dR2) < 0.05 ? "costs some fit" : "costs a lot of fit";
  out.push(
    `Removing ${dropped}${droppedVif !== undefined ? ` (VIF ${droppedVif.toFixed(2)})` : ""} ${cost}: R² moves from ${b.rSquared.toFixed(3)} to ${r.rSquared.toFixed(3)} (${dR2 <= 0 ? "−" : "+"}${Math.abs(dR2).toFixed(3)}).`,
  );

  // The remaining predictor that overlapped most with the removed one usually absorbs its share.
  const di = res.columns.findIndex((c) => c.key === cmp.dropKey);
  let p: { key: string; r: number } | null = null;
  for (let j = 0; j < res.columns.length; j++) {
    const rij = res.predictorCorrelation[di]?.[j];
    const col = res.columns[j];
    if (j === di || rij == null || !col) continue;
    if (!p || Math.abs(rij) > Math.abs(p.r)) p = { key: col.key, r: rij };
  }
  const pb = p ? b.coefficients.find((c) => c.key === p.key) : undefined;
  const pr = p ? r.coefficients.find((c) => c.key === p.key) : undefined;
  if (p && pb && pr && Math.abs(p.r) >= 0.3) {
    const seChange = ((pr.standardError - pb.standardError) / pb.standardError) * 100;
    out.push(
      `${pb.label}, which correlates r = ${f2(p.r)} with ${dropped}, picks up the shared signal: its coefficient moves from ${fc(pb.estimate)} to ${fc(pr.estimate)} and its standard error ${seChange <= 0 ? "falls" : "rises"} ${Math.abs(seChange).toFixed(0)}% (${fc(pb.standardError)} → ${fc(pr.standardError)}).`,
    );
  }

  const gained = r.coefficients.filter((c) => {
    const before = b.coefficients.find((x) => x.key === c.key);
    return before !== undefined && before.pValue >= ALPHA && c.pValue < ALPHA;
  });
  const lost = r.coefficients.filter((c) => {
    const before = b.coefficients.find((x) => x.key === c.key);
    return before !== undefined && before.pValue < ALPHA && c.pValue >= ALPHA;
  });
  for (const c of gained) {
    const before = b.coefficients.find((x) => x.key === c.key)!;
    out.push(`${c.label} goes from not significant (${fp(before.pValue)}) to significant (${fp(c.pValue)}).`);
  }
  for (const c of lost) {
    const before = b.coefficients.find((x) => x.key === c.key)!;
    out.push(`${c.label} goes from significant (${fp(before.pValue)}) to not significant (${fp(c.pValue)}).`);
  }
  if (!gained.length && !lost.length) out.push(`No remaining factor changes significance at the ${ALPHA * 100}% level.`);

  const bv = maxVif(cmp.baseline.vif);
  const rv = r.k > 1 ? maxVif(cmp.reduced.vif) : null;
  if (bv && rv) {
    if (bv.vif >= 5 && rv.vif < 5) {
      out.push(`The highest VIF falls from ${bv.vif.toFixed(2)} to ${rv.vif.toFixed(2)}, below the common screening guide of 5.`);
    } else if (bv.vif < 5) {
      out.push(`The full model had no VIF above 5 (highest ${bv.vif.toFixed(2)}), so this refit mainly shows the cost of leaving a factor out.`);
    } else {
      out.push(`The highest VIF moves from ${bv.vif.toFixed(2)} to ${rv.vif.toFixed(2)} (${lc(rv.label)}).`);
    }
  }

  if (bv && bv.vif >= 5 && Math.abs(dR2) < 0.02) {
    out.push("Takeaway: the removed factor mostly duplicated information already in the model. Dropping it gives clearer, more stable coefficients at almost no cost in fit.");
  } else if (Math.abs(dR2) >= 0.02) {
    out.push("Takeaway: the removed factor carried information of its own, so dropping it trades fit for simplicity.");
  }
  return out;
}
