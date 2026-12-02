import type { LabResult } from "@/lib/analysis/lab";
import { FailureNotice } from "./FailureNotice";
import { Notice, Panel, PanelTitle, Section } from "./primitives";
import { correlationFill, num, shortLabel } from "./format";
import { VifBars } from "./VifBars";

export function MulticollinearitySection({ result }: { result: LabResult }) {
  const cols = result.columns;
  const m = result.predictorCorrelation;
  return (
    <Section
      id="multicollinearity"
      eyebrow="Step 3 · Diagnostics"
      title="Multicollinearity: predictor correlations and VIF"
      description={
        <>
          When predictors move together, regression struggles to separate their effects: coefficients become unstable and
          standard errors inflate. The variance inflation factor is VIF<sub>j</sub> = 1 / (1 − R²<sub>j</sub>), where R²
          <sub>j</sub> comes from regressing predictor j on all other selected predictors. Supplier rating and production
          efficiency overlap by design; switch the overlap between low and high in the control panel to see the difference.
        </>
      }
    >
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Panel live>
          <PanelTitle hint="Pearson r between each pair of selected predictors. Darker = stronger. Use the correlation slider to see the blocks of related predictors emerge.">
            Predictor correlation matrix
          </PanelTitle>
          {cols.length < 2 ? (
            <Notice>Select at least two predictors to see pairwise correlations.</Notice>
          ) : (
            <div className="relative overflow-x-auto">
              <table className="border-separate border-spacing-0.5 text-[10px]">
                <caption className="sr-only">Pairwise Pearson correlations between selected predictors</caption>
                <thead>
                  <tr>
                    <td />
                    {cols.map((c) => (
                      <th key={c.key} scope="col" className="relative h-20 w-9 min-w-9 font-normal text-muted-foreground">
                        <span className="absolute bottom-1 left-1/2 origin-bottom-left -rotate-45 whitespace-nowrap">
                          {shortLabel(c.key, c.label)}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {cols.map((row, i) => (
                    <tr key={row.key}>
                      <th scope="row" className="pr-2 text-right font-normal whitespace-nowrap text-muted-foreground">
                        {shortLabel(row.key, row.label)}
                      </th>
                      {cols.map((col, j) => {
                        const r = m[i]?.[j] ?? null;
                        return (
                          <td
                            key={col.key}
                            className="size-9 min-w-9 rounded text-center font-mono text-foreground tabular transition-colors duration-500"
                            style={{ background: correlationFill(r) }}
                            title={`${row.label} × ${col.label}: ${num(r)}`}
                          >
                            <span className="sr-only">{row.label} with {col.label}: </span>
                            {r === null ? "n/a" : num(r, 2).replace("0.", ".")}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel live>
          <PanelTitle hint="VIF = 1 means no overlap with other predictors. Values above 5 or 10 are common prompts for a closer look.">
            VIF by predictor
          </PanelTitle>
          {result.vif.ok ? (
            result.vif.entries.length === 1 ? (
              <Notice>With a single predictor there is nothing to overlap with, so VIF is 1 by definition.</Notice>
            ) : (
              <VifBars entries={result.vif.entries} />
            )
          ) : (
            <FailureNotice failure={result.vif} />
          )}
          <div className="mt-4">
            <Notice>
              The 5 and 10 thresholds are screening heuristics, not pass/fail rules. A high VIF does not bias coefficients;
              it widens their uncertainty. Whether it matters depends on whether you need individual effects or just
              predictions.
            </Notice>
          </div>
        </Panel>
      </div>
    </Section>
  );
}
