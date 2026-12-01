import { describe, expect, it } from "vitest";
import { fUpperP, tQuantile, tTwoSidedP } from "@/lib/analysis/distributions";

// Reference values computed with SciPy 1.18 (scipy.stats.t / scipy.stats.f).
describe("t and F distributions match SciPy", () => {
  it.each([
    [2.0, 10, 0.07338803477074037],
    [0.5, 3, 0.651447964848151],
    [3.7, 45, 0.0005849763287252286],
    [1.2, 1, 0.4422841232473911],
  ])("two-sided p for t=%f, df=%i", (t, df, expected) => {
    expect(tTwoSidedP(t, df)).toBeCloseTo(expected, 10);
  });

  it("handles very small p-values with relative precision", () => {
    const p = tTwoSidedP(8.0, 200);
    expect(Math.abs(p - 9.879200909330596e-14) / 9.879200909330596e-14).toBeLessThan(1e-6);
  });

  it.each([
    [0.975, 5, 2.5705818356363146],
    [0.975, 30, 2.0422724563012378],
    [0.995, 2, 9.924843200918287],
  ])("t quantile q=%f df=%i", (q, df, expected) => {
    expect(tQuantile(q, df)).toBeCloseTo(expected, 8);
  });

  it("F upper-tail p", () => {
    expect(fUpperP(3.2, 2, 20)).toBeCloseTo(0.062267393688584964, 10);
    const p = fUpperP(15.0, 9, 390);
    expect(Math.abs(p - 5.645269641745755e-21) / 5.645269641745755e-21).toBeLessThan(1e-6);
  });
});
