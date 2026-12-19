import { describe, it, expect } from "vitest";
import { generateDataset } from "../lib/analysis/dataset";
import { DEFAULT_SETTINGS } from "../lib/analysis/lab";
import { deliveryReview, exceptionsCsv } from "../lib/analysis/delivery";

const rows = generateDataset(DEFAULT_SETTINGS);
describe("Delivery score review", () => {
  it("includes scores equal to the threshold in the passing group", () => {
    const target = rows[0]!.deliveryPerformance;
    expect(deliveryReview(rows.slice(0, 1), target)).toMatchObject({
      met: 1,
      share: 100,
      below: [],
    });
  });
  it("uses only the selected observations without changing source order", () => {
    const subset = rows.slice(0, 20);
    const r = deliveryReview(subset, 70);
    expect(r.met + r.below.length).toBe(20);
    expect(subset).toEqual(rows.slice(0, 20));
    expect(r.misses.every((m, i) => !i || r.misses[i - 1]!.gap >= m.gap)).toBe(true);
  });
  it("does not rank factors if a group is empty", () => {
    expect(deliveryReview(rows, 0).factors).toEqual([]);
    expect(deliveryReview(rows.slice(0, 2), 100).factors).toEqual([]);
    expect(deliveryReview([], 70).average).toBeNull();
  });
  it("excludes constant factors and standardises against the full sample", () => {
    const [a, b] = rows;
    const review = deliveryReview(
      [
        { ...a!, deliveryPerformance: 65, orderVolume: 100, supplierCapacity: 2000 },
        { ...b!, deliveryPerformance: 75, orderVolume: 200, supplierCapacity: 2000 },
      ],
      70,
    );
    expect(review.factors.find((f) => f.key === "orderVolume")).toMatchObject({
      difference: 2,
      low: 100,
      high: 200,
    });
    expect(review.factors.some((f) => f.key === "supplierCapacity")).toBe(false);
  });
  it("reproduces the default overview and sorts the biggest differences first", () => {
    const r = deliveryReview(rows, 70);
    expect(r.met).toBe(200);
    expect(r.factors[0]?.key).toBe("supplierRating");
    expect(r.factors.every((f, i) => !i || r.factors[i - 1]!.difference >= f.difference)).toBe(
      true,
    );
  });
  it("exports every shortfall with its original ID, score, target and gap", () => {
    const r = deliveryReview(rows, 75);
    const [header, ...body] = exceptionsCsv(r).trim().split("\r\n");
    expect(header).toContain("target_score,shortfall_points");
    expect(body).toHaveLength(r.misses.length);
    for (const [i, row] of body.entries()) {
      const cells = row.split(",").map(Number);
      expect(cells[0]).toBe(r.misses[i]?.id);
      expect(cells.at(-3)).toBeLessThan(75);
      expect(cells.at(-2)).toBe(75);
      expect(cells.at(-1)).toBeCloseTo(75 - cells.at(-3)!);
    }
  });
});
