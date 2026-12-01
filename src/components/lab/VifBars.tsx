import type { VifEntry } from "@/lib/analysis/stats";
import { cn } from "@/lib/utils";
import { num } from "./format";

/** Horizontal VIF bars with screening-guide markers at 5 and 10. Bars ease to new values. */
export function VifBars({ entries, compareTo }: { entries: VifEntry[]; compareTo?: Map<string, number> }) {
  const top = Math.max(12, ...entries.map((e) => e.vif), ...(compareTo ? [...compareTo.values()] : [])) * 1.08;
  const pct = (v: number) => `${Math.min(100, (v / top) * 100)}%`;
  return (
    <div>
      <ul className="space-y-2.5">
        {entries.map((e) => {
          const before = compareTo?.get(e.key);
          return (
            <li key={e.key} className="grid grid-cols-[8.5rem_minmax(0,1fr)_3.5rem] items-center gap-3 text-xs sm:grid-cols-[12rem_minmax(0,1fr)_4rem]">
              <span className="truncate text-muted-foreground">{e.label}</span>
              <div className="relative h-4 rounded bg-muted/60" aria-hidden>
                <div className="absolute inset-y-0 w-px bg-caution/60" style={{ left: pct(5) }} />
                <div className="absolute inset-y-0 w-px bg-negative/70" style={{ left: pct(10) }} />
                {before !== undefined ? (
                  <div className="absolute top-0 h-full w-0.5 rounded bg-foreground/50 transition-all duration-500" style={{ left: pct(before) }} title={`Baseline ${num(before)}`} />
                ) : null}
                <div
                  className={cn(
                    "h-full rounded transition-all duration-500 ease-out",
                    e.vif >= 10 ? "bg-negative" : e.vif >= 5 ? "bg-caution" : "bg-positive/80",
                  )}
                  style={{ width: pct(e.vif) }}
                />
              </div>
              <span className="text-right font-mono text-foreground tabular">
                <span className="sr-only">{e.label} VIF </span>
                {num(e.vif, 2)}
                {before !== undefined ? <span className="sr-only">, baseline {num(before, 2)}</span> : null}
              </span>
            </li>
          );
        })}
      </ul>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground" aria-hidden>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-px bg-caution" /> 5: common screening guide</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-px bg-negative" /> 10: stricter guide</span>
        {compareTo ? <span className="inline-flex items-center gap-1.5"><span className="h-3 w-0.5 bg-foreground/50" /> baseline value</span> : null}
      </div>
    </div>
  );
}
