import { PREDICTORS, type SyntheticRow, type PredictorKey, datasetToCsv } from "./dataset";
import { mean } from "./stats";

const checks: Record<PredictorKey, string> = {
  orderVolume: "Check whether large orders need to be split across dispatches.",
  orderFrequency: "Compare order cadence with the available dispatch windows.",
  supplierCapacity: "Check supplier commitments against available weekly capacity.",
  geographicDistance: "Review transit buffers on longer routes.",
  supplierRating: "Check the underlying supplier metrics before acting on ratings.",
  inventoryAvailability: "Check stock availability when orders are placed.",
  productionEfficiency: "Compare planned output with production records.",
  disruptionLevel: "Review disruption logs and contingency plans for the lowest scores.",
  communicationEffectiveness: "Check how quickly dispatch changes reach the receiving team.",
};

export function deliveryReview(rows: readonly SyntheticRow[], target: number) {
  const below = rows
    .filter((r) => r.deliveryPerformance < target)
    .sort((a, b) => a.deliveryPerformance - b.deliveryPerformance || a.id - b.id);
  const meets = rows.filter((r) => r.deliveryPerformance >= target);
  const factors =
    below.length && meets.length
      ? PREDICTORS.flatMap((p) => {
          const values = rows.map((r) => r[p.key]);
          const average = mean(values);
          const sd = Math.sqrt(mean(values.map((x) => (x - average) ** 2)));
          if (!sd) return [];
          const low = mean(below.map((r) => r[p.key]));
          const high = mean(meets.map((r) => r[p.key]));
          const difference = Math.abs(low - high) / sd;
          return [{ ...p, low, high, difference, check: checks[p.key] }];
        })
          .filter((p) => p.difference > 1e-8)
          .sort((a, b) => b.difference - a.difference)
      : [];
  return {
    target,
    below,
    met: meets.length,
    total: rows.length,
    share: rows.length ? (100 * meets.length) / rows.length : 0,
    average: rows.length ? mean(rows.map((r) => r.deliveryPerformance)) : null,
    misses: below.map((r) => ({ ...r, gap: target - r.deliveryPerformance })),
    factors,
  };
}
export function exceptionsCsv(review: ReturnType<typeof deliveryReview>) {
  const [header, ...data] = datasetToCsv(review.below).trimEnd().split(/\r?\n/);
  return (
    [
      header + ",target_score,shortfall_points",
      ...data.map((line, i) => line + "," + review.target + "," + review.misses[i]!.gap.toFixed(1)),
    ].join("\r\n") + "\r\n"
  );
}
