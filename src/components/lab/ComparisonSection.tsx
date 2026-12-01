import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { maxVif, type LabResult } from "@/lib/analysis/lab";
import type { OlsResult, VifResult } from "@/lib/analysis/stats";
import { cn } from "@/lib/utils";
import { FailureNotice } from "./FailureNotice";
import { CountUp, Notice, Panel, PanelTitle, Section } from "./primitives";
import { coef, num, signed } from "./format";
import { VifBars } from "./VifBars";

function ModelCard({ title, subtitle, ols, vif, base }: { title: string; subtitle: string; ols: OlsResult; vif: VifResult; base?: { ols: OlsResult; vif: VifResult } }) {
  const top = maxVif(vif);
  const baseTop = base ? maxVif(base.vif) : null;
  const metrics = ols.ok
    ? [
        { label: "R²", value: ols.rSquared, delta: base?.ols.ok ? ols.rSquared - base.ols.rSquared : null, d: 3 },
        { label: "Adjusted R²", value: ols.adjustedRSquared, delta: base?.ols.ok ? ols.adjustedRSquared - base.ols.adjustedRSquared : null, d: 3 },
        { label: "Residual SE", value: ols.residuals.residualStandardError, delta: base?.ols.ok ? ols.residuals.residualStandardError - base.ols.residuals.residualStandardError : null, d: 2 },
        { label: "Highest VIF", value: top?.vif ?? null, delta: top && baseTop ? top.vif - baseTop.vif : null, d: 2 },
      ]
    : [];
  return (
    <Panel live>
      <p className="font-mono text-[11px] tracking-widest text-primary uppercase">{title}</p>
      <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
      {!ols.ok ? (
        <div className="mt-3">
          <FailureNotice failure={ols} />
        </div>
      ) : (
        <dl className="mt-4 grid grid-cols-2 gap-3">
          {metrics.map((m) => (
            <div key={m.label} className="rounded-lg border border-border bg-background/40 p-3">
              <dt className="text-[11px] text-muted-foreground">{m.label}</dt>
              <dd className="mt-0.5 font-mono text-xl text-foreground">
                <CountUp value={m.value} format={(v) => v.toFixed(m.d)} />
              </dd>
              {m.delta !== null ? (
                <dd className="font-mono text-[11px] text-muted-foreground tabular">
                  {signed(m.delta, m.d)} vs baseline
                </dd>
              ) : null}
            </div>
          ))}
        </dl>
      )}
    </Panel>
  );
}

export function ComparisonSection({ result, onDropChange }: { result: LabResult; onDropChange: (key: string) => void }) {
  const cmp = result.comparison;
  const b = cmp.baseline;
  const r = cmp.reduced;
  const baseVif = new Map(b.vif.ok ? b.vif.entries.map((e) => [e.key, e.vif]) : []);
  const baseCoef = new Map(b.ols.ok ? b.ols.coefficients.map((c) => [c.key, c]) : []);

  return (
    <Section
      id="comparison"
      eyebrow="Step 4 · Model comparison"
      title="Baseline vs reduced model"
      description="Remove one predictor and refit. Dropping an overlapping predictor can lower the remaining VIFs, but it can also reduce fit and shift the other coefficients, because they now absorb part of the removed effect. Neither model is automatically the better one."
    >
      {result.columns.length === 0 ? (
        <Notice>Select predictors in the control panel to compare models.</Notice>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Label htmlFor="drop-select" className="text-sm">
              Predictor to remove
            </Label>
            <div className="w-72 max-w-full">
              <Select {...(cmp.dropKey ? { value: cmp.dropKey } : {})} onValueChange={onDropChange}>
                <SelectTrigger id="drop-select" aria-label="Predictor to remove">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {result.columns.map((c) => (
                    <SelectItem key={c.key} value={c.key}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2">
            <ModelCard title="Baseline" subtitle={`All ${result.columns.length} selected predictors`} ols={b.ols} vif={b.vif} />
            <ModelCard title="Reduced" subtitle={`Without ${cmp.dropLabel?.toLowerCase() ?? "—"}`} ols={r.ols} vif={r.vif} base={b} />
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
            <Panel live>
              <PanelTitle hint="Bars show the reduced model; the thin marker shows each predictor's baseline VIF.">
                VIF after removal
              </PanelTitle>
              {r.vif.ok ? (
                r.vif.entries.length > 1 ? (
                  <VifBars entries={r.vif.entries} compareTo={baseVif} />
                ) : (
                  <Notice>The reduced model has one predictor or fewer, so VIF is not informative.</Notice>
                )
              ) : (
                <FailureNotice failure={r.vif} />
              )}
            </Panel>

            <Panel className="p-0">
              <div className="p-5 pb-3">
                <PanelTitle hint="How each remaining coefficient moves when the chosen predictor leaves the model.">
                  Coefficient changes
                </PanelTitle>
              </div>
              {r.ols.ok ? (
                <div className="relative overflow-x-auto">
                  <table className="w-full min-w-[460px] text-xs">
                    <caption className="sr-only">Coefficients in baseline and reduced models</caption>
                    <thead>
                      <tr className="border-y border-border text-left text-muted-foreground">
                        <th scope="col" className="px-5 py-2 font-medium">Predictor</th>
                        <th scope="col" className="px-3 py-2 text-right font-medium">Baseline b</th>
                        <th scope="col" className="px-3 py-2 text-right font-medium">Reduced b</th>
                        <th scope="col" className="px-5 py-2 text-right font-medium">Change</th>
                      </tr>
                    </thead>
                    <tbody className="font-mono tabular">
                      {r.ols.coefficients.map((c) => {
                        const before = baseCoef.get(c.key);
                        const change = before && before.estimate !== 0 ? ((c.estimate - before.estimate) / Math.abs(before.estimate)) * 100 : null;
                        const flipped = before ? Math.sign(before.estimate) !== Math.sign(c.estimate) : false;
                        return (
                          <tr key={c.key} className="border-b border-border/60">
                            <th scope="row" className="px-5 py-2 text-left font-sans font-normal text-foreground">{c.label}</th>
                            <td className="px-3 py-2 text-right text-muted-foreground">{before ? coef(before.estimate) : "—"}</td>
                            <td className="px-3 py-2 text-right text-foreground">{coef(c.estimate)}</td>
                            <td className={cn("px-5 py-2 text-right", flipped ? "text-caution" : Math.abs(change ?? 0) >= 20 ? "text-foreground" : "text-muted-foreground")}>
                              {change === null ? "—" : `${signed(change, 1)}%`}
                              {flipped ? " · sign flip" : ""}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="px-5 pb-5">
                  <FailureNotice failure={r.ols} />
                </div>
              )}
            </Panel>
          </div>
          {!b.ols.ok && b.ols.kind === "singular" && r.ols.ok ? (
            <Notice>
              The baseline cannot be fitted because of perfect collinearity, but removing {cmp.dropLabel?.toLowerCase()} resolves it.
              This is the standard remedy when one variable is an exact re-expression of another.
            </Notice>
          ) : null}
          {b.ols.ok && r.ols.ok ? (
            <p className="text-xs text-muted-foreground">
              Adjusted R² {r.ols.adjustedRSquared >= b.ols.adjustedRSquared ? "rises" : "falls"} by{" "}
              <span className="font-mono">{num(Math.abs(r.ols.adjustedRSquared - b.ols.adjustedRSquared), 4)}</span>. A small
              loss in fit may be acceptable for more stable, interpretable coefficients; a large loss suggests the removed
              predictor carried distinct information.
            </p>
          ) : null}
        </div>
      )}
    </Section>
  );
}
