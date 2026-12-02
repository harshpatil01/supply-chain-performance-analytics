import { describe, expect, it } from "vitest";
import { N_ROWS, PREDICTORS, datasetToCsv, generateDataset } from "@/lib/analysis/dataset";
import { ALPHA, DEFAULT_SETTINGS, computeLab, maxVif, strongestCorrelation, type LabResult } from "@/lib/analysis/lab";
import { pearson } from "@/lib/analysis/stats";

describe("synthetic dataset", () => {
  it("has 400 rows and nine predictors plus the outcome", () => {
    const rows = generateDataset({ noise: 1, correlation: 0.55, overlap: "high" });
    expect(rows).toHaveLength(N_ROWS);
    expect(PREDICTORS).toHaveLength(9);
    const header = datasetToCsv(rows).split("\n")[0]!.split(",");
    expect(header).toHaveLength(11); // row_id + 9 predictors + outcome
  });

  it("is deterministic: same settings give identical data and results", () => {
    expect(datasetToCsv(generateDataset({ noise: 1.5, correlation: 0.3, overlap: "high" }))).toBe(
      datasetToCsv(generateDataset({ noise: 1.5, correlation: 0.3, overlap: "high" })),
    );
    const a = computeLab(DEFAULT_SETTINGS);
    const b = computeLab({ ...DEFAULT_SETTINGS });
    expect(a.ols.ok && b.ols.ok && a.ols.rSquared === b.ols.rSquared).toBe(true);
  });

  it("keeps every value inside its stated range", () => {
    const rows = generateDataset({ noise: 3, correlation: 0.98, overlap: "high" });
    for (const p of PREDICTORS) {
      for (const r of rows) {
        expect(r[p.key]).toBeGreaterThanOrEqual(p.min);
        expect(r[p.key]).toBeLessThanOrEqual(p.max);
      }
    }
    for (const r of rows) {
      expect(r.deliveryPerformance).toBeGreaterThanOrEqual(0);
      expect(r.deliveryPerformance).toBeLessThanOrEqual(100);
    }
  });
});

describe("controls move results in the expected direction", () => {
  it("more noise lowers R²", () => {
    const low = computeLab({ ...DEFAULT_SETTINGS, noise: 0.5 }).ols;
    const high = computeLab({ ...DEFAULT_SETTINGS, noise: 3 }).ols;
    if (!low.ok || !high.ok) throw new Error("fit failed");
    expect(high.rSquared).toBeLessThan(low.rSquared);
  });

  it("stronger predictor correlation raises the maximum VIF", () => {
    const weak = maxVif(computeLab({ ...DEFAULT_SETTINGS, correlation: 0, overlap: "low" }).vif);
    const strong = maxVif(computeLab({ ...DEFAULT_SETTINGS, correlation: 0.98 }).vif);
    expect(weak!.vif).toBeLessThan(1.5);
    expect(strong!.vif).toBeGreaterThan(10);
  });

  it("removing a predictor never raises R² (nested OLS models)", () => {
    const res = computeLab(DEFAULT_SETTINGS);
    const { baseline, reduced } = res.comparison;
    if (!baseline.ols.ok || !reduced.ols.ok) throw new Error("fit failed");
    expect(reduced.ols.rSquared).toBeLessThanOrEqual(baseline.ols.rSquared + 1e-12);
    expect(reduced.ols.k).toBe(baseline.ols.k - 1);
  });

  it("recovers the generating slopes reasonably at low noise and low correlation", () => {
    const res = computeLab({ ...DEFAULT_SETTINGS, noise: 0.25, correlation: 0 });
    if (!res.ols.ok) throw new Error("fit failed");
    for (const c of res.ols.coefficients) {
      const truth = res.generatingSlopes[c.key]!;
      expect(Math.sign(c.estimate)).toBe(Math.sign(truth));
    }
  });

  it("stress tests produce helpful failures", () => {
    const dup = computeLab({ ...DEFAULT_SETTINGS, stress: "duplicate" });
    expect(dup.ols.ok).toBe(false);
    if (!dup.ols.ok) expect(dup.ols.kind).toBe("singular");
    const constant = computeLab({ ...DEFAULT_SETTINGS, stress: "constant" });
    expect(constant.ols.ok).toBe(false);
    if (!constant.ols.ok) expect(constant.ols.kind).toBe("zero-variance");
    const none = computeLab({ ...DEFAULT_SETTINGS, selected: [] });
    if (!none.ols.ok) expect(none.ols.kind).toBe("no-predictors");
    const tiny = computeLab({ ...DEFAULT_SETTINGS, sampleSize: 8 });
    if (!tiny.ols.ok) expect(tiny.ols.kind).toBe("too-few-observations");
    else throw new Error("expected too few observations");
  });
});

describe("strongestCorrelation", () => {
  it("picks the largest absolute r, whatever its sign, and skips undefined values", () => {
    const best = strongestCorrelation([
      { key: "a", label: "A", r: 0.4 },
      { key: "b", label: "B", r: -0.7 },
      { key: "c", label: "C", r: null },
    ]);
    expect(best?.key).toBe("b");
    expect(strongestCorrelation([{ key: "c", label: "C", r: null }])).toBeNull();
  });
});

describe("default dataset demonstrates multicollinearity", () => {
  const vifOf = (res: LabResult, key: string) => (res.vif.ok ? res.vif.entries.find((e) => e.key === key)?.vif : undefined);
  const coefOf = (ols: LabResult["ols"], key: string) => (ols.ok ? ols.coefficients.find((c) => c.key === key) : undefined);

  it("defaults to high overlap: supplier rating and production efficiency correlate about 0.9", () => {
    expect(DEFAULT_SETTINGS.overlap).toBe("high");
    const rows = generateDataset({ noise: DEFAULT_SETTINGS.noise, correlation: DEFAULT_SETTINGS.correlation, overlap: "high" });
    const r = pearson(rows.map((x) => x.supplierRating), rows.map((x) => x.productionEfficiency))!;
    expect(r).toBeGreaterThan(0.85);
    expect(r).toBeLessThan(0.95);
  });

  it("gives VIF above 5 for both overlapping predictors at high overlap, and below 5 everywhere at low", () => {
    const high = computeLab(DEFAULT_SETTINGS);
    expect(vifOf(high, "supplierRating")).toBeGreaterThan(5);
    expect(vifOf(high, "productionEfficiency")).toBeGreaterThan(5);
    const low = computeLab({ ...DEFAULT_SETTINGS, overlap: "low" });
    expect(maxVif(low.vif)!.vif).toBeLessThan(5);
  });

  it("default refit drops the high-VIF predictor: R² barely falls while the partner's SE and significance change", () => {
    const res = computeLab(DEFAULT_SETTINGS);
    expect(res.comparison.dropKey).toBe("supplierRating");
    const { baseline, reduced } = res.comparison;
    if (!baseline.ols.ok || !reduced.ols.ok) throw new Error("fit failed");
    expect(baseline.ols.rSquared - reduced.ols.rSquared).toBeLessThan(0.02);
    const before = coefOf(baseline.ols, "productionEfficiency")!;
    const after = coefOf(reduced.ols, "productionEfficiency")!;
    expect(after.standardError).toBeLessThan(before.standardError * 0.7);
    expect(after.estimate).toBeGreaterThan(before.estimate * 2);
    expect(before.pValue).toBeGreaterThanOrEqual(ALPHA);
    expect(after.pValue).toBeLessThan(ALPHA);
    expect(maxVif(reduced.vif)!.vif).toBeLessThan(5);
  });

  it("with low overlap the same production-efficiency effect is detectable in the full model", () => {
    const low = computeLab({ ...DEFAULT_SETTINGS, overlap: "low" });
    expect(coefOf(low.ols, "productionEfficiency")!.pValue).toBeLessThan(ALPHA);
  });
});

describe("default view", () => {
  it("uses the full 400-row dataset with all nine predictors", () => {
    expect(DEFAULT_SETTINGS.sampleSize).toBe(N_ROWS);
    const res = computeLab(DEFAULT_SETTINGS);
    expect(res.n).toBe(400);
    expect(res.columns).toHaveLength(9);
    if (!res.ols.ok) throw new Error("fit failed");
    expect(res.ols.n).toBe(400);
  });
});
