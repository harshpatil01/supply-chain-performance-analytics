import { Database, FlaskConical, RefreshCw } from "lucide-react";
import { maxVif, type LabResult } from "@/lib/analysis/lab";
import { HeroTrace } from "./HeroTrace";
import { Kpi } from "./primitives";
import { num } from "./format";

export const CONTEXT_LABEL =
  "University Project (SRH Hamburg), collaborative coursework, 2024; independently rebuilt as an interactive demo in 2026.";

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
  const largest = ols?.coefficients.reduce((a, b) => (Math.abs(b.standardized) > Math.abs(a.standardized) ? b : a));

  return (
    <section id="overview" aria-labelledby="overview-title" className="relative overflow-hidden border-b border-border bg-hero">
      <div className="absolute inset-0 bg-grid opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent)]" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-4 pt-8 pb-10 sm:px-6 sm:pt-12 lg:px-8 lg:pt-14">
        <p className="animate-fade-up font-mono text-xs tracking-[0.18em] text-muted-foreground uppercase">{CONTEXT_LABEL}</p>
        <div className="mt-5 grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            <h1 id="overview-title" style={delay(80)} className="animate-fade-up font-display text-[2.75rem] leading-[1.02] text-foreground sm:text-6xl">
              Delivery Performance <em className="text-primary">Analytics Lab</em>
            </h1>
            <p style={delay(160)} className="mt-4 max-w-xl text-[0.95rem] sm:text-base animate-fade-up leading-relaxed text-muted-foreground">
              Coursework Question 3 of 3, rebuilt: which of nine order, supplier and operations factors relate to delivery
              performance, and does the regression that says so survive a multicollinearity check? Walk through
              correlation, VIF screening, multiple regression and a refit without a high-VIF predictor, on a fresh
              synthetic 400-order dataset.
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
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-3 py-1 text-xs text-muted-foreground">
                <Database aria-hidden className="size-3.5" />
                Synthetic data · no real company, supplier or ERP
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-3 py-1 text-xs text-muted-foreground">
                <FlaskConical aria-hidden className="size-3.5" />
                Learning prototype, not a business tool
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
                  {ols && largest
                    ? `The model explains ${(ols.rSquared * 100).toFixed(1)}% of variance; largest standardized effect: ${largest.label.toLowerCase()} (β ${num(largest.standardized)}); highest VIF ${top ? num(top.vif) : "—"}.`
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
