import type { HTMLAttributes, ReactNode } from "react";
import { AlertTriangle, Info } from "lucide-react";
import { useCountUp } from "@/hooks/use-count-up";
import { cn } from "@/lib/utils";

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

export function Panel({ className, children, ...rest }: { className?: string; children: ReactNode } & HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("rounded-xl border border-border bg-card p-5 shadow-panel", className)} {...rest}>
      {children}
    </div>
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
export function CountUp({ value, format }: { value: number | null; format: (v: number) => string }) {
  const animated = useCountUp(value ?? 0);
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
}: {
  label: string;
  value: number | null;
  format: (v: number) => string;
  hint?: string;
  accent?: "primary" | "positive" | "caution";
}) {
  return (
    <div className="rounded-lg border border-border bg-background/40 p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-1 font-mono text-2xl font-medium tracking-tight",
          accent === "positive" ? "text-positive" : accent === "caution" ? "text-caution" : "text-primary",
        )}
      >
        <CountUp value={value} format={format} />
      </p>
      {hint ? <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
