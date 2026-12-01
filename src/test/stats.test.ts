import { describe, expect, it } from "vitest";
import { computeVif, fitOls, pearson, type Column } from "@/lib/analysis/stats";

const x1 = [2.0, 3.5, 1.0, 4.2, 5.1, 3.3, 2.8, 6.0, 4.4, 3.9, 5.5, 1.7];
const x2 = [10, 12, 9, 15, 14, 11, 13, 18, 12, 16, 17, 8];
const x3 = [1, 0, 2, 1, 3, 2, 1, 4, 2, 3, 2, 0];
const y = [5.1, 7.3, 3.9, 9.8, 10.2, 6.9, 7.0, 13.1, 8.4, 9.9, 12.0, 3.5];
const col = (key: string, values: number[]): Column => ({ key, label: key, values });

// Reference values from NumPy lstsq + SciPy for the same data.
describe("OLS matches NumPy/SciPy reference", () => {
  const res = fitOls([col("x1", x1), col("x2", x2)], y);

  it("fits coefficients, standard errors, t and p", () => {
    if (!res.ok) throw new Error(res.message);
    expect(res.intercept.estimate).toBeCloseTo(-2.0100068577626917, 9);
    expect(res.intercept.standardError).toBeCloseTo(0.3059266009421453, 9);
    expect(res.intercept.pValue).toBeCloseTo(0.0001027413937126954, 9);
    const [b1, b2] = res.coefficients;
    expect(b1?.estimate).toBeCloseTo(0.981361487534777, 9);
    expect(b1?.standardError).toBeCloseTo(0.08498675558673023, 9);
    expect(b1?.tStatistic).toBeCloseTo(11.54722851531005, 7);
    expect(b1?.pValue).toBeCloseTo(1.067754600779011e-6, 11);
    expect(b2?.estimate).toBeCloseTo(0.5072838305428586, 9);
    expect(b2?.standardError).toBeCloseTo(0.04144410839718802, 9);
    expect(b2?.pValue).toBeCloseTo(6.502659242932408e-7, 11);
  });

  it("reports fit statistics, 95% CI and residual summary", () => {
    if (!res.ok) throw new Error(res.message);
    expect(res.n).toBe(12);
    expect(res.dfResidual).toBe(9);
    expect(res.rSquared).toBeCloseTo(0.9963248779061418, 10);
    expect(res.adjustedRSquared).toBeCloseTo(0.9955081841075066, 10);
    expect(res.fStatistic).toBeCloseTo(1219.9491162675397, 6);
    const b1 = res.coefficients[0]!;
    expect(b1.ciLow).toBeCloseTo(0.981361487534777 - 2.262157162798205 * 0.08498675558673023, 8);
    expect(res.residuals.min).toBeCloseTo(-0.33249510439184604, 9);
    expect(res.residuals.q1).toBeCloseTo(-0.0784242530123398, 9);
    expect(res.residuals.median).toBeCloseTo(0.039527961679959756, 9);
    expect(res.residuals.q3).toBeCloseTo(0.09089469031855124, 9);
    expect(res.residuals.max).toBeCloseTo(0.36309089534218675, 9);
    expect(res.residuals.residualStandardError).toBeCloseTo(0.20401583065624612, 9);
  });

  it("computes Pearson r", () => {
    expect(pearson(x1, y)).toBeCloseTo(0.9670291667939485, 12);
  });

  it("computes VIF as the diagonal of the inverse correlation matrix", () => {
    const v = computeVif([col("x1", x1), col("x2", x2), col("x3", x3)]);
    if (!v.ok) throw new Error(v.message);
    expect(v.entries.map((e) => e.vif)[0]).toBeCloseTo(4.646483990189927, 9);
    expect(v.entries.map((e) => e.vif)[1]).toBeCloseTo(4.919076616099898, 9);
    expect(v.entries.map((e) => e.vif)[2]).toBeCloseTo(1.6835150165920538, 9);
  });
});

describe("edge cases return helpful failures instead of numbers", () => {
  it("no predictors", () => {
    const r = fitOls([], y);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.kind).toBe("no-predictors");
  });

  it("too few observations: needs predictors + 2 rows", () => {
    const r = fitOls([col("x1", x1.slice(0, 3)), col("x2", x2.slice(0, 3))], y.slice(0, 3));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.kind).toBe("too-few-observations");
    expect(fitOls([col("x1", x1.slice(0, 4)), col("x2", x2.slice(0, 4))], y.slice(0, 4)).ok).toBe(true);
  });

  it("zero-variance predictor", () => {
    const r = fitOls([col("x1", x1), col("c", x1.map(() => 7))], y);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.kind).toBe("zero-variance");
    expect(pearson(x1.map(() => 7), y)).toBeNull();
  });

  it("singular matrix from an exact linear duplicate", () => {
    const r = fitOls([col("x1", x1), col("dup", x1.map((v) => v / 40 + 3))], y);
    expect(r.ok).toBe(false);
    if (!r.ok && r.kind === "singular") expect(r.pairs).toEqual([["x1", "dup"]]);
    else throw new Error("expected singular");
    expect(computeVif([col("x1", x1), col("dup", x1.map((v) => v * 2))]).ok).toBe(false);
  });

  it("constant outcome", () => {
    const r = fitOls([col("x1", x1)], x1.map(() => 50));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.kind).toBe("outcome-constant");
  });
});
