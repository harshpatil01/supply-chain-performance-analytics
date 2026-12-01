import { ArrowDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Section } from "./primitives";

const QUESTIONS = [
  {
    number: "Q1",
    title: "Sales and margin exploration",
    summary:
      "Bring five transaction tables together and explore sales and sales-margin patterns across 2008–2010.",
    methods: "Data integration · exploratory analysis",
    interactive: false,
  },
  {
    number: "Q2",
    title: "Three-group comparison",
    summary:
      "Compare three groups using descriptive statistics, normality checks and ANOVA, then interpret the hypothesis test.",
    methods: "Descriptives · normality · ANOVA",
    interactive: false,
  },
  {
    number: "Q3",
    title: "Delivery-performance drivers",
    summary:
      "Study nine predictors with descriptives, scatter plots and correlation; screen multicollinearity, fit and compare regression models, and interpret the result.",
    methods: "Pearson r · VIF · OLS regression",
    interactive: true,
  },
] as const;

export function CourseworkScope() {
  return (
    <Section
      id="coursework-scope"
      eyebrow="Coursework scope · 2024"
      title="Three questions. One interactive rebuild."
      description="The collaborative SRH Hamburg Business Intelligence and Big Data examination covered three analytical tasks. This independent 2026 demo rebuilds Question 3 only; Questions 1 and 2 are shown as context, not implemented analyses."
    >
      <ol
        className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-3"
        aria-label="Three coursework questions"
      >
        {QUESTIONS.map((question) => (
          <li
            key={question.number}
            className={cn(
              "flex min-w-0 flex-col rounded-xl border bg-card p-4 shadow-panel",
              question.interactive ? "border-primary/45" : "border-border",
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={cn(
                  "font-mono text-xs font-semibold",
                  question.interactive ? "text-primary" : "text-muted-foreground",
                )}
              >
                {question.number}
              </span>
              <span
                className={cn(
                  "rounded-full border px-2 py-0.5 font-mono text-[10px] tracking-wide uppercase",
                  question.interactive
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border bg-muted/50 text-muted-foreground",
                )}
              >
                {question.interactive ? "Interactive module" : "Scope only · not rebuilt"}
              </span>
            </div>
            <h3 className="mt-3 text-base font-semibold text-foreground">{question.title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              {question.summary}
            </p>
            <p className="mt-3 font-mono text-[11px] text-foreground/75">{question.methods}</p>
            {question.interactive ? (
              <a
                href="#case-study"
                className="mt-4 inline-flex items-center gap-1.5 self-start rounded text-xs font-medium text-primary underline-offset-4 hover:underline focus-visible:underline"
              >
                Explore the Q3 case study <ArrowDown aria-hidden className="size-3.5" />
              </a>
            ) : null}
          </li>
        ))}
      </ol>
      <div className="mt-3 grid gap-2 rounded-xl border border-border bg-muted/40 p-4 text-xs leading-relaxed text-muted-foreground md:grid-cols-2">
        <p>
          <span className="font-medium text-foreground">Attribution:</span> collaborative SRH
          Hamburg coursework, 2024; Question 3 independently rebuilt in 2026 with Lovable / AI
          assistance.
        </p>
        <p>
          <span className="font-medium text-foreground">Source boundary:</span> high-level summaries
          only. No exam datasets, answers, grades, statistical outputs, answer charts or original
          visuals are included.
        </p>
      </div>
    </Section>
  );
}
