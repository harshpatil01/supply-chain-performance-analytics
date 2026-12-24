import { useState, useMemo } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  Download,
  SlidersHorizontal,
  RotateCcw,
  Target,
  ChartNoAxesColumn,
} from "lucide-react";
import { maxVif, type LabResult } from "@/lib/analysis/lab";
import { type SyntheticRow, type PredictorKey } from "@/lib/analysis/dataset";
import { deliveryReview, exceptionsCsv } from "@/lib/analysis/delivery";
import { downloadBlob } from "@/lib/download";
import { Kpi } from "./primitives";
import { HeroTrace } from "./HeroTrace";
import { NotebookCell } from "./NotebookCell";
import "./delivery.css";

const CONTEXT_LABEL =
  "University Project (SRH University) · Collaborative coursework, 2024 · Rebuilt as an interactive demo in 2026 with AI assistance · Synthetic data";

export function Overview({
  result,
  trace,
  rows,
  explore,
}: {
  result: LabResult;
  trace: readonly number[];
  rows: SyntheticRow[];
  explore: (key: PredictorKey) => void;
}) {
  const [target, setTarget] = useState(70);
  const [limit, show] = useState(5);
  const [choice, select] = useState<PredictorKey>();
  const review = useMemo(() => deliveryReview(rows, target), [rows, target]);
  const factor = review.factors.find((f) => f.key === choice) ?? review.factors[0];
  const ols = result.ols.ok ? result.ols : null;
  const top = maxVif(result.vif);
  function change(n: number) {
    setTarget(n);
    select(undefined);
    show(5);
  }
  function save() {
    downloadBlob(
      new Blob([exceptionsCsv(review)], { type: "text/csv;charset=utf-8" }),
      "delivery-below-" + target + ".csv",
    );
  }
  return (
    <section
      id="overview"
      className="delivery mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      aria-labelledby="overview-title"
    >
      <p className="dc-context">{CONTEXT_LABEL}</p>
      <div className="dc-hero">
        <div>
          <div className="dc-kicker">
            <span />
            Supply chain analytics
          </div>
          <h1 id="overview-title">Delivery Performance</h1>
          <p>
            Set a delivery target, find the biggest shortfalls and compare the two groups across
            nine factors.
          </p>
          <div className="dc-buttons">
            <a className="dc-primary" href="#exceptions">
              Review shortfalls <ArrowDown />
            </a>
            <a href="#main">
              <SlidersHorizontal />
              Model controls
            </a>
          </div>
        </div>
        <NotebookCell result={result} />
      </div>
      <div className="dc-grid">
        <div className="dc-panel">
          <div className="dc-title">
            <Target />
            <h2>Target tracker</h2>
            <button className="dc-link" onClick={() => change(70)}>
              <RotateCcw />
              Reset
            </button>
          </div>
          <div className="dc-summary" aria-live="polite">
            <div
              className="dc-ring"
              style={{
                background:
                  "conic-gradient(var(--positive) " + review.share + "%, var(--primary) 0)",
              }}
            >
              <div>
                <b>{review.share.toFixed(1)}%</b>
                <small>Meeting target</small>
              </div>
            </div>
            <dl>
              {[
                ["At or above", review.met],
                ["Below target", review.below.length],
                ["Mean score", review.average?.toFixed(1) ?? "—"],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <label className="dc-range">
            Target score <b>{target} / 100</b>
            <input
              aria-label="Target score"
              type="range"
              min="0"
              max="100"
              step="1"
              value={target}
              onChange={(e) => change(Number(e.target.value))}
            />
          </label>
          <p className="dc-muted">
            {review.total} records · Scores reflect on-time, in-full delivery.
          </p>
        </div>
        <div className="dc-panel">
          <div className="dc-title">
            <ChartNoAxesColumn />
            <h2>What stands out?</h2>
          </div>
          {factor ? (
            <>
              <label className="dc-select">
                <span className="sr-only">Compare factor</span>
                <select value={factor.key} onChange={(e) => select(e.target.value as PredictorKey)}>
                  {review.factors.map((f, i) => (
                    <option value={f.key} key={f.key}>
                      {i + 1}. {f.label}
                    </option>
                  ))}
                </select>
              </label>
              <div className="dc-bars">
                {[
                  ["Below target", factor.low],
                  ["At or above", factor.high],
                ].map(([label, n]) => (
                  <div key={label}>
                    <span>{label}</span>
                    <i>
                      <em style={{ width: (100 * Number(n)) / factor.max + "%" }} />
                    </i>
                    <b>{Number(n).toFixed(2)}</b>
                  </div>
                ))}
              </div>
              <p className="dc-muted">
                Group means · {factor.unit}. The gap is {factor.difference.toFixed(2)} standard
                deviations.
              </p>
              <p className="dc-check">{factor.check}</p>
              <a className="dc-link" href="#correlation" onClick={() => explore(factor.key)}>
                Inspect association <ArrowUpRight />
              </a>
            </>
          ) : (
            <p className="dc-check">
              No measurable group difference. Try another target or a larger sample.
            </p>
          )}
        </div>
      </div>
      <section className="dc-panel" id="exceptions">
        <div className="dc-title">
          <h2>
            Below target <span>{review.below.length}</span>
          </h2>
          <button className="dc-link" disabled={!review.below.length} onClick={save}>
            <Download />
            Export shortfalls
          </button>
        </div>
        {review.misses.length ? (
          <>
            <p className="dc-muted">
              Largest gaps first. Group differences suggest where to look but cannot explain
              individual outcomes.
            </p>
            <div className="relative overflow-x-auto">
              <table>
                <thead>
                  <tr>
                    <th>Record</th>
                    <th>Score</th>
                    <th>Gap (pts)</th>
                    <th>Distance (km)</th>
                    <th>In stock (%)</th>
                    <th>Disruption / 10</th>
                  </tr>
                </thead>
                <tbody>
                  {review.misses.slice(0, limit).map((r) => (
                    <tr key={r.id}>
                      <th scope="row">#{r.id}</th>
                      <td>{r.deliveryPerformance.toFixed(1)}</td>
                      <td>{r.gap.toFixed(1)}</td>
                      <td>{r.geographicDistance}</td>
                      <td>{r.inventoryAvailability.toFixed(1)}</td>
                      <td>{r.disruptionLevel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="dc-more">
              {limit < review.misses.length && (
                <button className="dc-link" onClick={() => show((n) => n + 20)}>
                  Show more
                </button>
              )}
              {limit > 5 && (
                <button className="dc-link" onClick={() => show(5)}>
                  Show fewer
                </button>
              )}
            </div>
          </>
        ) : (
          <p className="dc-check">Every record meets the current target.</p>
        )}
      </section>
      <div className="dc-grid" id="diagnostics">
        <HeroTrace values={trace} noise={result.settings.noise} />
        <div className="dc-panel">
          <div className="dc-title">
            <h2>Model diagnostics</h2>
            <a href="#regression" className="dc-link">
              Regression <ArrowUpRight />
            </a>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-4 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
            <Kpi label="R²" value={ols?.rSquared ?? null} format={(v) => v.toFixed(3)} />
            <Kpi
              label="Adjusted R²"
              value={ols?.adjustedRSquared ?? null}
              format={(v) => v.toFixed(3)}
              accent="positive"
            />
            <Kpi label="Observations" value={result.n} format={(v) => Math.round(v).toString()} />
            <Kpi
              label="Highest VIF"
              value={top?.vif ?? null}
              format={(v) => v.toFixed(2)}
              accent="caution"
            />
          </div>
          <p className="dc-muted">
            {!result.ols.ok
              ? result.ols.message
              : top
                ? "Highest VIF · " +
                  top.label +
                  ". Review the refit before interpreting individual effects."
                : "Check the selected predictors below."}
          </p>
        </div>
      </div>
    </section>
  );
}
