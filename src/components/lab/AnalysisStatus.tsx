import { cn } from "@/lib/utils";

/**
 * Shows an animated trace only while the deferred recomputation is pending,
 * then the measured time of the last recompute. Nothing here is simulated.
 */
export function AnalysisStatus({ running, lastMs }: { running: boolean; lastMs: number | null }) {
  return (
    <div className="mt-2 flex items-center gap-2 text-xs">
      <svg viewBox="0 0 60 16" className="h-4 w-14 shrink-0" aria-hidden>
        <polyline
          points="0,12 8,10 14,13 20,6 27,9 33,3 40,8 47,5 53,9 60,4"
          fill="none"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cn("transition-colors", running ? "animate-trace stroke-primary" : "stroke-muted-foreground/50")}
        />
      </svg>
      <span className={cn("min-w-0", running ? "text-primary" : "text-muted-foreground")}>
        {running
          ? "Analysis running…"
          : lastMs !== null
            ? `Up to date · recomputed in ${lastMs < 1 ? "< 1" : lastMs.toFixed(0)} ms`
            : "Up to date"}
      </span>
    </div>
  );
}
