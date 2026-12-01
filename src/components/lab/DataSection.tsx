import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DATASET_SEED, N_ROWS, OUTCOME, PREDICTORS, type SyntheticRow } from "@/lib/analysis/dataset";
import { Panel, PanelTitle, Section } from "./primitives";
import { num } from "./format";

const LATENT_LABEL = { scale: "Order scale", reliability: "Operational reliability", geography: "Independent" } as const;

export function DataSection({ preview, onDownload }: { preview: SyntheticRow[]; onDownload: () => void }) {
  return (
    <Section
      id="data"
      eyebrow="Data"
      title="Synthetic dataset, assumptions and limitations"
      description={`${N_ROWS} rows generated deterministically from fixed seed ${DATASET_SEED}. The data is invented for this demo: it represents no real company, supplier or ERP system, and contains no exam dataset or original coursework result.`}
    >
      <div className="space-y-4">
        <Panel className="p-0">
          <div className="p-5 pb-3">
            <PanelTitle hint="Generating effect = change in the delivery score, in points, for a one-standard-deviation increase in the predictor, as built into the simulation.">
              Variable definitions
            </PanelTitle>
          </div>
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[820px] text-xs">
              <caption className="sr-only">Definitions of the nine predictors and the outcome</caption>
              <thead>
                <tr className="border-y border-border text-left text-muted-foreground">
                  <th scope="col" className="px-5 py-2 font-medium">Variable</th>
                  <th scope="col" className="px-3 py-2 font-medium">Definition</th>
                  <th scope="col" className="px-3 py-2 font-medium">Unit</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Mean ± SD</th>
                  <th scope="col" className="px-3 py-2 font-medium">Shared factor</th>
                  <th scope="col" className="px-5 py-2 text-right font-medium">Generating effect / SD</th>
                </tr>
              </thead>
              <tbody>
                {PREDICTORS.map((p) => (
                  <tr key={p.key} className="border-b border-border/60 align-top">
                    <th scope="row" className="px-5 py-2 text-left font-medium text-foreground">{p.label}<div className="font-mono text-[10px] font-normal text-muted-foreground">{p.csv}</div></th>
                    <td className="px-3 py-2 text-muted-foreground">{p.definition}</td>
                    <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">{p.unit}</td>
                    <td className="px-3 py-2 text-right font-mono whitespace-nowrap text-muted-foreground">{p.mean} ± {p.sd}</td>
                    <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">{LATENT_LABEL[p.latent]}</td>
                    <td className="px-5 py-2 text-right font-mono text-foreground">{p.trueEffect > 0 ? "+" : ""}{num(p.trueEffect, 1)}</td>
                  </tr>
                ))}
                <tr className="align-top">
                  <th scope="row" className="px-5 py-2 text-left font-medium text-primary">{OUTCOME.label}<div className="font-mono text-[10px] font-normal text-muted-foreground">{OUTCOME.csv}</div></th>
                  <td className="px-3 py-2 text-muted-foreground">{OUTCOME.definition}</td>
                  <td className="px-3 py-2 text-muted-foreground">{OUTCOME.unit}</td>
                  <td className="px-3 py-2 text-right font-mono text-muted-foreground">baseline {OUTCOME.baseline}</td>
                  <td className="px-3 py-2 text-muted-foreground">Outcome</td>
                  <td className="px-5 py-2 text-right text-muted-foreground">—</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Panel>

        <div className="grid gap-4 lg:grid-cols-2">
          <Panel>
            <PanelTitle>How the data is generated</PanelTitle>
            <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
              <li>A seeded Mulberry32 generator with Box–Muller draws three shared factors (order scale, operational reliability, geography) and one own draw per predictor, per row.</li>
              <li>Each standardized predictor = a·factor + √(1 − a²)·own draw, where a = correlation strength × loading. Disruption loads negatively on reliability.</li>
              <li>Values are rescaled to realistic units, clipped to plausible ranges and rounded.</li>
              <li>Delivery score = {OUTCOME.baseline} + Σ (generating effect × standardized predictor) + noise, with noise SD = 4 × noise level, clipped to 0–100 and rounded to 0.1.</li>
              <li>Moving a slider re-weights the same underlying draws, so results change smoothly and identically every time.</li>
            </ol>
          </Panel>
          <Panel>
            <PanelTitle>Limitations</PanelTitle>
            <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
              <li>The true relationships are linear and additive by construction, so OLS fits well. Real operations data is messier.</li>
              <li>Clipping at range limits and at 0/100 adds slight non-linearity at the extremes.</li>
              <li>Rows are independent with constant-variance noise; there is no time, supplier grouping or seasonality.</li>
              <li>p-values and intervals use classical OLS assumptions and describe only these synthetic observations.</li>
              <li>Generating effects are illustrative choices, not estimates of any real-world effect.</li>
            </ul>
          </Panel>
        </div>

        <Panel className="p-0">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 p-5 pb-3">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-foreground">First rows at current settings</h3>
              <p className="mt-1 text-xs text-muted-foreground">Preview of 6 of {N_ROWS} rows.</p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={onDownload}>
              <Download aria-hidden /> Download CSV
            </Button>
          </div>
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[900px] font-mono text-[11px] tabular">
              <caption className="sr-only">First six synthetic rows</caption>
              <thead>
                <tr className="border-y border-border text-right text-muted-foreground">
                  <th scope="col" className="px-3 py-2 pl-5 text-left font-medium">#</th>
                  {PREDICTORS.map((p) => (
                    <th key={p.key} scope="col" className="px-3 py-2 font-sans font-medium">{p.label}</th>
                  ))}
                  <th scope="col" className="px-3 py-2 pr-5 font-sans font-medium text-primary">Delivery</th>
                </tr>
              </thead>
              <tbody>
                {preview.map((r) => (
                  <tr key={r.id} className="border-b border-border/60 text-right text-muted-foreground">
                    <td className="px-3 py-1.5 pl-5 text-left">{r.id}</td>
                    {PREDICTORS.map((p) => (
                      <td key={p.key} className="px-3 py-1.5">{r[p.key].toFixed(p.decimals)}</td>
                    ))}
                    <td className="px-3 py-1.5 pr-5 text-foreground">{r.deliveryPerformance.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </Section>
  );
}
