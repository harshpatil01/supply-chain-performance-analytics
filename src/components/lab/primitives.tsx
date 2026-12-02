import type { HTMLAttributes, ReactNode } from "react";
import { AlertTriangle, Info, Lightbulb } from "lucide-react";
import { useCountUp } from "@/hooks/use-count-up";
import { cn } from "@/lib/utils";
import { useRecalcVersion } from "./recalc";

export function Section({
  id,
  eyebrow,
  title,
  description,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24">
      <div className="mb-5 max-w-3xl">
        <p className="font-mono text-xs tracking-[0.18em] text-primary uppercase">{eyebrow}</p>
        <h2 id={`${id}-title`} className="mt-2 font-display text-3xl leading-tight text-foreground sm:text-4xl">
          {title}
        </h2>
        {description ? <div className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</div> : null}
      </div>
      {children}
    </section>
  );
}

/**
 * A card. `live` panels show a one-shot light sweep along their top edge after each real
 * recalculation, so a reader sees which charts just redrew.
 */
export function Panel({
  className,
  children,
  live,
  ...rest
}: { className?: string; children: ReactNode; live?: boolean } & HTMLAttributes<HTMLDivElement>) {
  const version = useRecalcVersion();
  return (
    <div className={cn("rounded-xl border border-border bg-card p-5 shadow-panel", live && "relative", className)} {...rest}>
      {live && version > 0 ? (
        <span aria-hidden className="pointer-events-none absolute inset-x-3 top-0 h-px overflow-hidden">
          <span key={version} className="absolute inset-0 animate-sweep bg-linear-to-r from-transparent via-primary to-transparent" />
        </span>
      ) : null}
      {children}
    </div>
  );
}

/** Plain-English "What this means" card; lines come pre-written from src/lib/analysis. */
export function MeaningCard({ id, lines }: { id: string; lines: readonly string[] }) {
  return (
    <Panel live className="border-primary/30 bg-primary/5">
      <div className="flex items-center gap-2">
        <Lightbulb aria-hidden className="size-4 shrink-0 text-primary" />
        <h3 id={`${id}-title`} className="text-sm font-semibold text-foreground">
          What this means
        </h3>
      </div>
      <ul className="mt-3 space-y-2 text-sm leading-relaxed text-foreground/90">
        {lines.map((line) => {
          const takeaway = line.startsWith("Takeaway:");
          return (
            <li key={line} className={cn("grid grid-cols-[0.75rem_minmax(0,1fr)] gap-2", takeaway && "pt-1 font-medium text-foreground")}>
              <span aria-hidden className={cn("mt-2 size-1.5 rounded-full", takeaway ? "bg-primary" : "bg-muted-foreground/60")} />
              <span className="min-w-0">{line}</span>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

export function PanelTitle({ children, hint }: { children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="mb-4">
      <h3 className="text-sm font-semibold text-foreground">{children}</h3>
      {hint ? <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warning"; children: ReactNode }) {
  const Icon = tone === "warning" ? AlertTriangle : Info;
  return (
    <div
      role={tone === "warning" ? "status" : undefined}
      className={cn(
        "flex gap-3 rounded-lg border p-3 text-sm leading-relaxed",
        tone === "warning"
          ? "border-caution/40 bg-caution/10 text-foreground"
          : "border-border bg-muted/60 text-muted-foreground",
      )}
    >
      <Icon aria-hidden className={cn("mt-0.5 size-4 shrink-0", tone === "warning" ? "text-caution" : "text-primary")} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** A number that counts from its previous value to the new one. Screen readers get the final value. */
export function CountUp({
  value,
  format,
  from,
  duration,
}: {
  value: number | null;
  format: (v: number) => string;
  /** Start value for a first-render entrance count (e.g. 0). Omit to start at the value. */
  from?: number;
  duration?: number;
}) {
  const animated = useCountUp(value ?? 0, duration, from);
  if (value === null || !Number.isFinite(value)) return <span>—</span>;
  return (
    <>
      <span aria-hidden className="tabular">{format(animated)}</span>
      <span className="sr-only">{format(value)}</span>
    </>
  );
}

export function Kpi({
  label,
  value,
  format,
  hint,
  accent,
  entrance,
  delay = 0,
}: {
  label: string;
  value: number | null;
  format: (v: number) => string;
  hint?: string;
  accent?: "primary" | "positive" | "caution";
  /** Fade the card in after `delay` ms and count the number up from 0 on first render. */
  entrance?: boolean;
  delay?: number;
}) {
  return (
    <div
      className={cn("rounded-lg border border-border bg-background/40 p-4", entrance && "animate-fade-up")}
      style={entrance ? { animationDelay: `${delay}ms` } : undefined}
    >
      <p className="text-xs text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-1 font-mono text-2xl font-medium tracking-tight",
          accent === "positive" ? "text-positive" : accent === "caution" ? "text-caution" : "text-primary",
        )}
      >
        {entrance ? <CountUp value={value} format={format} from={0} duration={1200} /> : <CountUp value={value} format={format} />}
      </p>
      {hint ? <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
