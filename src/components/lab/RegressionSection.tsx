import { Fragment } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { PREDICTORS } from "@/lib/analysis/dataset";
import type { LabResult } from "@/lib/analysis/lab";
import type { OlsSuccess } from "@/lib/analysis/stats";
import { cn } from "@/lib/utils";
import { FailureNotice } from "./FailureNotice";
import { Kpi, Notice, Panel, PanelTitle, Section } from "./primitives";
import { coef, num, pValue, shortLabel } from "./format";

export function RegressionSection({ result }: { result: LabResult }) {
  const ols = result.ols;
  return (
    <Section
      id="regression"
      eyebrow="Step 2 · Multiple regression"
      title="OLS multiple linear regression"
      description={
        <>
          Delivery performance = b₀ + b₁x₁ + … + bₖxₖ + ε, fitted by ordinary least squares on the selected predictors. Each
          coefficient is the expected change in the score for a one-unit increase in that predictor,{" "}
          <em>holding the other selected predictors constant</em>.
        </>
      }
    >
      {!ols.ok ? (
        <FailureNotice failure={ols} />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            <Kpi label="R²" value={ols.rSquared} format={(v) => v.toFixed(3)} hint="Share of variance explained" />
            <Kpi label="Adjusted R²" value={ols.adjustedRSquared} format={(v) => v.toFixed(3)} accent="positive" hint="Penalised for predictor count" />
            <Kpi label="Sample size n" value={ols.n} format={(v) => Math.round(v).toString()} hint={`${ols.k} predictors, df = ${ols.dfResidual}`} />
            <Kpi label="Intercept b₀" value={ols.intercept.estimate} format={(v) => num(v, 2)} hint="Score when all x = 0 (extrapolated)" />
            <Kpi label="Residual SE" value={ols.residuals.residualStandardError} format={(v) => v.toFixed(2)} hint="Typical miss, score points" />
            <Kpi label={`F(${ols.k}, ${ols.dfResidual})`} value={ols.fStatistic} format={(v) => v.toFixed(1)} accent="caution" hint={`Overall p ${pValue(ols.fPValue)}`} />
          </div>

          <FittedEquation ols={ols} />

          <Panel live>
            <PanelTitle hint="Standardized coefficients (β) put predictors on a common scale: outcome SDs per one predictor SD. Whiskers show the 95% confidence interval.">
              Coefficient plot
            </PanelTitle>
            <CoefficientPlot result={result} />
          </Panel>

          <Panel className="p-0">
            <div className="p-5 pb-3">
              <PanelTitle hint="Classical OLS standard errors assuming independent, constant-variance errors. p-values are two-sided t-tests of b = 0 and describe only these synthetic observations. The generating slope is the true per-unit effect used to build the data.">
                Coefficient table
              </PanelTitle>
            </div>
            <div className="relative overflow-x-auto">
              <table className="w-full min-w-[980px] text-sm">
                <caption className="sr-only">OLS coefficients for selected predictors</caption>
                <thead>
                  <tr className="border-y border-border text-left text-xs text-muted-foreground">
                    <th scope="col" className="px-5 py-2 font-medium">Predictor</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">Coefficient b</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">Std. error</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">t</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">p-value</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">95% CI</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">β (std.)</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">Generating slope</th>
                    <th scope="col" className="px-5 py-2 font-medium">Direction</th>
                  </tr>
                </thead>
                <tbody className="font-mono text-xs whitespace-nowrap tabular">
                  <tr className="border-b border-border/60 text-muted-foreground">
                    <th scope="row" className="px-5 py-2 text-left font-sans font-normal">Intercept</th>
                    <td className="px-3 py-2 text-right">{coef(ols.intercept.estimate)}</td>
                    <td className="px-3 py-2 text-right">{coef(ols.intercept.standardError)}</td>
                    <td className="px-3 py-2 text-right">{num(ols.intercept.tStatistic)}</td>
                    <td className="px-3 py-2 text-right">{pValue(ols.intercept.pValue)}</td>
                    <td className="px-3 py-2 text-right">[{coef(ols.intercept.ciLow)}, {coef(ols.intercept.ciHigh)}]</td>
                    <td className="px-3 py-2 text-right">—</td>
                    <td className="px-3 py-2 text-right">—</td>
                    <td className="px-5 py-2 font-sans">—</td>
                  </tr>
                  {ols.coefficients.map((c) => {
                    const up = c.estimate > 0;
                    const crossesZero = c.ciLow <= 0 && c.ciHigh >= 0;
                    const truth = result.generatingSlopes[c.key];
                    return (
                      <tr key={c.key} className="border-b border-border/60 transition-colors hover:bg-muted/40">
                        <th scope="row" className="px-5 py-2 text-left font-sans font-normal text-foreground">{c.label}</th>
                        <td className="px-3 py-2 text-right text-foreground">{coef(c.estimate)}</td>
                        <td className="px-3 py-2 text-right">{coef(c.standardError)}</td>
                        <td className="px-3 py-2 text-right">{num(c.tStatistic)}</td>
                        <td className={cn("px-3 py-2 text-right", c.pValue < 0.05 ? "text-foreground" : "text-muted-foreground")}>{pValue(c.pValue)}</td>
                        <td className="px-3 py-2 text-right">[{coef(c.ciLow)}, {coef(c.ciHigh)}]</td>
                        <td className="px-3 py-2 text-right text-foreground">{num(c.standardized, 3)}</td>
                        <td className="px-3 py-2 text-right text-muted-foreground">{truth == null ? "n/a" : coef(truth)}</td>
                        <td className="px-5 py-2 font-sans">
                          <span className={cn("inline-flex items-center gap-1", up ? "text-positive" : "text-negative")}>
                            {up ? <ArrowUpRight aria-hidden className="size-3.5" /> : <ArrowDownRight aria-hidden className="size-3.5" />}
                            {up ? "Higher → better" : "Higher → worse"}
                          </span>
                          {crossesZero ? <span className="ml-2 text-muted-foreground">(CI spans 0)</span> : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <Panel>
              <PanelTitle hint="Residual = observed − fitted score. A median near 0 and roughly symmetric quartiles are what OLS assumes.">
                Residual summary
              </PanelTitle>
              <dl className="grid grid-cols-3 gap-3 font-mono text-sm tabular sm:grid-cols-6">
                {(
                  [
                    ["Min", ols.residuals.min],
                    ["Q1", ols.residuals.q1],
                    ["Median", ols.residuals.median],
                    ["Q3", ols.residuals.q3],
                    ["Max", ols.residuals.max],
                    ["Mean", ols.residuals.mean],
                  ] as const
                ).map(([k, v]) => (
                  <div key={k}>
                    <dt className="font-sans text-[11px] text-muted-foreground">{k}</dt>
                    <dd className="text-foreground">{num(Math.abs(v) < 5e-10 ? 0 : v, 2)}</dd>
                  </div>
                ))}
              </dl>
            </Panel>
            <Notice>
              <p>
                <strong className="text-foreground">Reading direction:</strong> a positive coefficient means higher values of
                that predictor go with higher delivery performance once the other selected predictors are held fixed; a
                negative one means lower. Signs can differ from the simple correlation when predictors overlap. Inferential
                results (standard errors, p-values, intervals) apply only to these generated observations.
              </p>
            </Notice>
          </div>
          {ols.n < 10 * ols.k ? (
            <Notice tone="warning">
              Only {ols.n} observations for {ols.k} predictors. A common rule of thumb asks for at least 10 per predictor;
              estimates here are unstable and intervals wide.
            </Notice>
          ) : null}
        </div>
      )}
    </Section>
  );
}

function CoefficientPlot({ result }: { result: LabResult }) {
  if (!result.ols.ok) return null;
  const rows = result.ols.coefficients.map((c) => {
    const factor = c.estimate !== 0 ? c.standardized / c.estimate : 0;
    const lo = c.ciLow * factor;
    const hi = c.ciHigh * factor;
    return { key: c.key, label: c.label, beta: c.standardized, lo: Math.min(lo, hi), hi: Math.max(lo, hi) };
  });
  const extent = Math.max(0.2, ...rows.map((r) => Math.max(Math.abs(r.lo), Math.abs(r.hi)))) * 1.1;
  const pos = (v: number) => `${((v + extent) / (2 * extent)) * 100}%`;
  return (
    <ul className="space-y-2" aria-label="Standardized coefficients with 95% confidence intervals">
      {rows.map((r) => (
        <li key={r.key} className="grid grid-cols-[8.5rem_minmax(0,1fr)_3.5rem] items-center gap-3 text-xs sm:grid-cols-[12rem_minmax(0,1fr)_4rem]">
          <span className="truncate text-muted-foreground">{r.label}</span>
          <div className="relative h-5" aria-hidden>
            <div className="absolute inset-y-0 left-1/2 w-px bg-muted-foreground/40" />
            <div
              className={cn("absolute top-1/2 h-0.5 -translate-y-1/2 rounded transition-all duration-500 ease-out", r.beta >= 0 ? "bg-positive/60" : "bg-negative/60")}
              style={{ left: pos(r.lo), width: `calc(${pos(r.hi)} - ${pos(r.lo)})` }}
            />
            <div
              className={cn("absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card transition-all duration-500 ease-out", r.beta >= 0 ? "bg-positive" : "bg-negative")}
              style={{ left: pos(r.beta) }}
            />
          </div>
          <span className="text-right font-mono text-foreground tabular">
            <span className="sr-only">{r.label}: </span>
            {num(r.beta, 2)}
            <span className="sr-only">, 95% interval {num(r.lo, 2)} to {num(r.hi, 2)}</span>
          </span>
        </li>
      ))}
      <li className="grid grid-cols-[8.5rem_minmax(0,1fr)_3.5rem] gap-3 pt-1 font-mono text-[10px] text-muted-foreground sm:grid-cols-[12rem_minmax(0,1fr)_4rem]" aria-hidden>
        <span />
        <span className="flex justify-between">
          <span>{num(-extent, 2)}</span>
          <span>0</span>
          <span>{num(extent, 2)}</span>
        </span>
        <span />
      </li>
    </ul>
  );
}

/** The current fitted equation in raw units, plus one worked reading of its largest standardized term. */
function FittedEquation({ ols }: { ols: OlsSuccess }) {
  const largest = ols.coefficients.reduce((a, b) => (Math.abs(b.standardized) > Math.abs(a.standardized) ? b : a));
  const unit = PREDICTORS.find((p) => p.key === largest.key)?.unit;
  return (
    <Panel live id="regression-equation" className="scroll-mt-24">
      <PanelTitle hint="Recomputed from the current synthetic fit, in raw units. It is not the coursework's equation and changes with every input.">
        Fitted regression equation
      </PanelTitle>
      <p className="font-mono text-sm leading-7 text-foreground">
        <span className="text-muted-foreground">Predicted delivery score</span> = {coef(ols.intercept.estimate)}
        {ols.coefficients.map((c) => (
          <Fragment key={c.key}>
            {" "}
            <span className="whitespace-nowrap">
            {c.estimate < 0 ? "−" : "+"}{" "}
            <span className={c.estimate < 0 ? "text-negative" : "text-positive"}>{coef(Math.abs(c.estimate))}</span> ×{" "}
            {shortLabel(c.key, c.label)}
            </span>
          </Fragment>
        ))}
      </p>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        <strong className="font-medium text-foreground">How to read it:</strong> holding the other selected predictors fixed, a
        one-unit increase in {largest.label.toLowerCase()}
        {unit ? ` (${unit})` : ""} changes the predicted score by {num(largest.estimate, 3)} points
        {largest.ciLow <= 0 && largest.ciHigh >= 0 ? ", although its 95% interval includes zero" : ` (p ${pValue(largest.pValue)})`}.
        The intercept is the score when every predictor is 0, an extrapolation outside the data.
      </p>
    </Panel>
  );
}
