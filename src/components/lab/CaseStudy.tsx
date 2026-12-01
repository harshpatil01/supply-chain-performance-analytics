import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight, BookOpen, RotateCcw, Route as RouteIcon, SlidersHorizontal } from "lucide-react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { maxVif, strongestCorrelation, type LabResult } from "@/lib/analysis/lab";
import { cn } from "@/lib/utils";
import { useRecalcVersion } from "./recalc";
import { Section } from "./primitives";
import { num, pValue, shortLabel } from "./format";

/** The nine independent variables exactly as the coursework question names them. */
const COURSE_VARIABLES = [
  "Order Volume",
  "Order Frequency",
  "Supplier Capacity",
  "Geographical Distance",
  "Supplier Own Performance Metrics",
  "Inventory Levels",
  "Production Efficiency",
  "Supply Chain Disruptions",
  "Communication Effectiveness",
];

const COURSE_TASKS = [
  "Multivariate descriptive statistics",
  "Scatter plots and Pearson correlations of delivery performance with each variable; interpret each relationship",
  "Check predictor multicollinearity with a correlation matrix and VIF",
  "Fit a regression; assess R², adjusted R² and significance",
  "Consider removing high-correlation / high-VIF predictors, refit and compare fit and significance",
  "Interpret the regression equation",
];

const TRY = [
  ["Noise and correlation sliders", "watch R², VIFs and every coefficient recompute"],
  ["Predictor checkboxes", "fit the model on any subset of the nine variables"],
  ["Predictor to remove", "refit without it and compare baseline vs reduced model"],
  ["Stress tests", "add a duplicate or constant predictor and see the diagnostics explain the failure"],
  ["Synthetic CSV", "download all 400 generated rows at the current settings"],
] as const;

type RevealState = "static" | "armed" | "play";

/**
 * Plays the step sequence when the path first scrolls into view, and again on replay().
 * Static without JS or with reduced motion; `run` changes per play so the steps remount and restart.
 */
function useRevealPath<T extends Element>() {
  const ref = useRef<T>(null);
  const [state, setState] = useState<RevealState>("static");
  const [run, setRun] = useState(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setState("armed");
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setState("play");
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const replay = useCallback(() => {
    if (reduced) return;
    setRun((r) => r + 1);
    setState("play");
  }, [reduced]);
  return { ref, state: reduced ? ("static" as const) : state, run, replay, reduced };
}

function buildSteps(result: LabResult) {
  const ols = result.ols.ok ? result.ols : null;
  const strongest = strongestCorrelation(result.outcomeCorrelations);
  const top = maxVif(result.vif);
  const b = result.comparison.baseline.ols;
  const r = result.comparison.reduced.ols;
  return [
    {
      title: "Describe",
      detail: "Descriptive statistics and a scatter plot for any predictor",
      href: "#data",
      metric: `${result.n} orders · ${result.columns.length} predictors`,
    },
    {
      title: "Correlate",
      detail: "Pearson r with delivery performance, interpreted per variable",
      href: "#correlation",
      metric: strongest ? `strongest r ${num(strongest.r)} · ${shortLabel(strongest.key, strongest.label)}` : "no predictors",
    },
    {
      title: "Screen",
      detail: "Predictor correlation matrix and VIF",
      href: "#multicollinearity",
      metric: top ? `highest VIF ${num(top.vif)}` : result.vif.ok ? "needs 2+ predictors" : "singular / undefined",
    },
    {
      title: "Fit",
      detail: "OLS regression: R², adjusted R², F-test, coefficient p-values",
      href: "#regression",
      metric: ols ? `R² ${ols.rSquared.toFixed(3)} · F p ${pValue(ols.fPValue)}` : "not fitted",
    },
    {
      title: "Refit and compare",
      detail: "Remove a high-correlation / high-VIF predictor and refit",
      href: "#comparison",
      metric: b.ok && r.ok ? `adj. R² ${b.adjustedRSquared.toFixed(3)} → ${r.adjustedRSquared.toFixed(3)}` : "not comparable",
    },
    {
      title: "Interpret",
      detail: "Fitted equation and a plain-language read-out",
      href: "#regression-equation",
      metric: ols ? `equation with ${ols.k} term${ols.k === 1 ? "" : "s"}` : "no equation",
    },
  ];
}

function ColumnHeading({ icon: Icon, tag, title }: { icon: typeof BookOpen; tag: string; title: string }) {
  return (
    <div>
      <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-widest text-primary uppercase">
        <Icon aria-hidden className="size-3.5" />
        {tag}
      </p>
      <h3 className="mt-1 text-base font-semibold text-foreground">{title}</h3>
    </div>
  );
}

function Connector() {
  return (
    <div aria-hidden className="flex items-center justify-center text-muted-foreground/70">
      <ArrowDown className="size-4 lg:hidden" />
      <ArrowRight className="hidden size-4 lg:block" />
    </div>
  );
}

export function CaseStudy({ result }: { result: LabResult }) {
  const version = useRecalcVersion();
  const { ref: pathRef, state: reveal, run, replay, reduced } = useRevealPath<HTMLOListElement>();
  const steps = buildSteps(result);

  return (
    <Section
      id="case-study"
      eyebrow="Case study · 30 seconds"
      title="Coursework question → analysis → model comparison"
      description="What the 2024 course asked, what this 2026 synthetic rebuild walks through, and what you can change yourself."
    >
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1.1fr)_auto_minmax(0,0.9fr)]">
        <div className="rounded-xl border border-border bg-card p-5 shadow-panel">
          <ColumnHeading icon={BookOpen} tag="Course scope · 2024" title="What Question 3 asked" />
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Using the course&apos;s Delivery Performance Dataset, analyse delivery performance against nine independent variables:
          </p>
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="The nine independent variables">
            {COURSE_VARIABLES.map((v) => (
              <li key={v} className="rounded border border-border bg-background/50 px-2 py-0.5 text-[11px] text-foreground/90">
                {v}
              </li>
            ))}
          </ul>
          <ol className="mt-4 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-muted-foreground marker:font-mono marker:text-primary">
            {COURSE_TASKS.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
        </div>

        <Connector />

        <div className="rounded-xl border border-primary/30 bg-card p-5 shadow-panel">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
            <ColumnHeading icon={RouteIcon} tag="This rebuild · 2026" title="The analysis path, interactive" />
            <button
              type="button"
              onClick={replay}
              disabled={reduced}
              aria-describedby={reduced ? "replay-note" : undefined}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden disabled:opacity-60"
            >
              <RotateCcw aria-hidden className="size-3.5" />
              Replay analysis path
            </button>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Same questions, answered on fresh synthetic data. Each value below updates when you change an input.
            {reduced ? <span id="replay-note"> Replay is off because your device asks for reduced motion; all steps are shown.</span> : null}
          </p>
          <ol key={run} ref={pathRef} className="relative mt-4 space-y-1">
            <span
              aria-hidden
              className={cn("absolute top-3 bottom-3 left-[0.6875rem] w-px bg-border", reveal === "play" && "animate-grow-y")}
            />
            {steps.map((s, i) => (
              <li
                key={s.title}
                className={cn("relative", reveal === "armed" && "opacity-0", reveal === "play" && "animate-step-in")}
                style={reveal === "play" ? { animationDelay: `${150 + i * 220}ms` } : undefined}
              >
                <a
                  href={s.href}
                  className="group grid grid-cols-[1.5rem_minmax(0,1fr)] gap-3 rounded-lg p-1.5 transition-colors hover:bg-muted/60 focus-visible:bg-muted/60"
                >
                  <span
                    className={cn(
                      "relative grid size-6 place-items-center rounded-full border border-primary/50 bg-background font-mono text-[11px] text-primary",
                      reveal === "play" && "animate-step-activate",
                    )}
                    style={reveal === "play" ? { animationDelay: `${250 + i * 220}ms` } : undefined}
                  >
                    {version > 0 ? (
                      <span
                        key={version}
                        aria-hidden
                        className="absolute inset-0 animate-ping-once rounded-full border border-primary"
                        style={{ animationDelay: `${i * 90}ms` }}
                      />
                    ) : null}
                    {i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <span className="text-sm font-medium text-foreground group-hover:text-primary">{s.title}</span>
                      <span
                        key={version}
                        className={cn("rounded px-1 font-mono text-[11px] text-muted-foreground tabular", version > 0 && "animate-value-flash")}
                        style={version > 0 ? { animationDelay: `${i * 90}ms` } : undefined}
                      >
                        {s.metric}
                      </span>
                    </span>
                    <span className="block text-xs leading-snug text-muted-foreground">{s.detail}</span>
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </div>

        <Connector />

        <div className="rounded-xl border border-border bg-card p-5 shadow-panel">
          <ColumnHeading icon={SlidersHorizontal} tag="Try it" title="What you can interact with" />
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-muted-foreground">
            {TRY.map(([what, why]) => (
              <li key={what}>
                <span className="font-medium text-foreground">{what}</span>: {why}
              </li>
            ))}
          </ul>
          <a
            href="#main"
            className="mt-4 inline-flex items-center gap-1.5 rounded text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:underline"
          >
            Go to the control panel <span aria-hidden>↓</span>
          </a>
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-3 rounded-xl border border-border bg-muted/40 p-4 text-xs leading-relaxed md:grid-cols-2">
        <div className="min-w-0">
          <dt className="font-medium text-foreground">Course scope (2024)</dt>
          <dd className="mt-0.5 text-muted-foreground">
            Collaborative SRH Hamburg coursework by Rogy Jacob, Harsh Patil, Mohammad Alkhasawneh and Shivam Singh, analysing
            the course&apos;s own Delivery Performance Dataset.
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="font-medium text-foreground">This rebuild (2026)</dt>
          <dd className="mt-0.5 text-muted-foreground">
            Independent, AI-assisted (Lovable) learning demo on fresh synthetic data. No course dataset, numeric results,
            correlations, VIFs, regression equations, slides or charts are used. Not actual supplier or company performance,
            and not for business use.
          </dd>
        </div>
      </dl>
    </Section>
  );
}
