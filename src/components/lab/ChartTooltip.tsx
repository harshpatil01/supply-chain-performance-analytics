import type { CSSProperties } from "react";
import type { TooltipProps } from "recharts";
import type { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";

export type TooltipRow = { label: string; value: string; swatch?: string };

/**
 * Shared chart tooltip: opaque warm off-white surface with dark text, so labels and values read
 * at a glance over the dark charts. Pass to Recharts as `content` via `tooltipContent()`.
 */
export function ChartTooltipCard({ title, rows, note }: { title: string; rows: TooltipRow[]; note?: string }) {
  return (
    <div className="max-w-[16rem] rounded-lg border border-tooltip-border bg-tooltip px-3 py-2.5 text-tooltip-foreground shadow-tooltip">
      <p className="text-xs leading-snug font-semibold">{title}</p>
      <dl className="mt-1.5 space-y-1">
        {rows.map((r) => (
          <div key={r.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-4 text-xs">
            <dt className="inline-flex min-w-0 items-center gap-1.5 text-tooltip-muted">
              {r.swatch ? <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: r.swatch }} /> : null}
              <span className="truncate">{r.label}</span>
            </dt>
            <dd className="font-mono font-semibold tabular">{r.value}</dd>
          </div>
        ))}
      </dl>
      {note ? <p className="mt-1.5 border-t border-tooltip-border pt-1.5 text-[11px] leading-snug text-tooltip-muted first-letter:uppercase">{note}</p> : null}
    </div>
  );
}

/** Builds a Recharts `content` renderer from the hovered datum. */
export function tooltipContent<T>(build: (datum: T) => { title: string; rows: TooltipRow[]; note?: string } | null) {
  return function Content({ active, payload }: TooltipProps<ValueType, NameType>) {
    const datum: unknown = payload?.[0]?.payload;
    if (!active || !datum) return null;
    const card = build(datum as T);
    return card ? <ChartTooltipCard {...card} /> : null;
  };
}

/** Wrapper props shared by every chart tooltip: above the marks, never intercepting the pointer. */
export const TOOLTIP_WRAPPER: CSSProperties = { outline: "none", pointerEvents: "none", zIndex: 20 };
