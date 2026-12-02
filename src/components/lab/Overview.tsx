import { RefreshCw } from "lucide-react";
import { maxVif, type LabResult } from "@/lib/analysis/lab";
import { HeroTrace } from "./HeroTrace";
import { Kpi } from "./primitives";
import { num } from "./format";

export const CONTEXT_LABEL =
  "University project (SRH Hamburg), collaborative coursework, 2024; independently rebuilt as an interactive demo in 2026 with AI assistance · synthetic data";

const SKILLS = [
  "Multivariate analysis",
  "Pearson correlation",
  "OLS multiple regression",
  "Multicollinearity / VIF",
  "Model comparison",
  "Chart interpretation",
  "Clear communication",
];

const delay = (ms: number) => ({ animationDelay: `${ms}ms` });

export function Overview({ result, trace }: { result: LabResult; trace: readonly number[] }) {
  const ols = result.ols.ok ? result.ols : null;
  const top = maxVif(result.vif);
  const cmp = result.comparison;
  const reduced = cmp.reduced.ols.ok ? cmp.reduced.ols : null;

  return (
    <section id="overview" aria-labelledby="overview-title" className="relative overflow-hidden border-b border-border bg-hero">
      <div className="absolute inset-0 bg-grid opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent)]" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-4 pt-8 pb-10 sm:px-6 sm:pt-12 lg:px-8 lg:pt-14">
        <p className="animate-fade-up font-mono text-xs tracking-[0.18em] text-muted-foreground uppercase">{CONTEXT_LABEL}</p>
        <div className="mt-5 grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            <h1 id="overview-title" style={delay(80)} className="animate-fade-up font-display text-[2.25rem] leading-[1.04] text-foreground sm:text-5xl xl:text-[3.5rem]">
              <span className="block">Business Intelligence &amp;</span>{" "}
              <em className="block text-primary">Supply Chain Performance Analytics</em>
            </h1>
            <p style={delay(120)} className="mt-4 max-w-xl animate-fade-up text-sm font-medium leading-relaxed text-foreground/85 sm:text-[0.95rem]">
              Regression and multicollinearity (VIF) analysis of delivery performance · interactive rebuild of Question 3 of
              an SRH Hamburg BI coursework exam (2024)
            </p>
            <p style={delay(160)} className="mt-3 max-w-xl text-[0.95rem] sm:text-base animate-fade-up leading-relaxed text-muted-foreground">
              Which of nine order, supplier and operations factors relate to delivery performance, and does the regression
              survive a multicollinearity check? Two of the factors deliberately overlap, so you can watch the VIF check and
              a refit change which effects look significant.
            </p>
            <div style={delay(200)} className="mt-6 max-w-xl animate-fade-up">
              <HeroTrace values={trace} noise={result.settings.noise} />
            </div>
            <a
              href="#coursework-scope"
              style={delay(220)}
              className="mt-5 inline-flex animate-fade-up items-center gap-1.5 rounded text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:underline"
            >
              See the full coursework scope <span aria-hidden>↓</span>
            </a>
            <div style={delay(280)} className="mt-5 flex animate-fade-up flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                <RefreshCw aria-hidden className="size-3.5" />
                All results update from synthetic data when you change inputs
              </span>
            </div>
          </div>

          <div style={delay(140)} className="min-w-0 animate-fade-up rounded-xl border border-border bg-card/80 p-5 shadow-panel backdrop-blur-sm">
            <h2 className="text-sm font-semibold text-foreground">30-second overview</h2>
            <dl className="mt-3 space-y-3 text-sm leading-relaxed">
              <div>
                <dt className="font-mono text-[11px] tracking-widest text-primary uppercase">Question</dt>
                <dd className="text-muted-foreground">Which of nine order, supplier and operations factors drive delivery performance, and is the regression trustworthy once overlapping predictors are checked?</dd>
              </div>
              <div>
                <dt className="font-mono text-[11px] tracking-widest text-primary uppercase">Method</dt>
                <dd className="text-muted-foreground">Descriptives and scatter plots → Pearson correlation → correlation matrix and VIF → OLS regression (R², adjusted R², significance) → refit without a high-VIF predictor → interpret the equation.</dd>
              </div>
              <div>
                <dt className="font-mono text-[11px] tracking-widest text-primary uppercase">Current read-out</dt>
                <dd className="text-foreground">
                  {ols
                    ? `The model explains ${(ols.rSquared * 100).toFixed(1)}% of variance. Highest VIF: ${top ? `${num(top.vif)} (${top.label.toLowerCase()})` : "—"}.${
                        reduced && cmp.dropLabel
                          ? ` Refit without ${cmp.dropLabel.toLowerCase()}: R² ${ols.rSquared.toFixed(3)} → ${reduced.rSquared.toFixed(3)}.`
                          : ""
                      }`
                    : result.ols.ok
                      ? ""
                      : `Model not fitted: ${result.ols.message}`}
                </dd>
              </div>
            </dl>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Kpi entrance delay={400} label="R²" value={ols?.rSquared ?? null} format={(v) => v.toFixed(3)} />
              <Kpi entrance delay={480} label="Adjusted R²" value={ols?.adjustedRSquared ?? null} format={(v) => v.toFixed(3)} accent="positive" />
              <Kpi entrance delay={560} label="Observations" value={result.n} format={(v) => Math.round(v).toString()} />
              <Kpi entrance delay={640} label="Highest VIF" value={top?.vif ?? null} format={(v) => v.toFixed(2)} accent="caution" />
            </div>
          </div>
        </div>

        <ul style={delay(500)} className="mt-8 flex animate-fade-up flex-wrap gap-2" aria-label="Skills demonstrated">
          {SKILLS.map((s) => (
            <li key={s} className="rounded-md border border-border bg-background/50 px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
              {s}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
