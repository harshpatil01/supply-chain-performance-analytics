import { useId } from "react";
import { useTweenedSeries } from "@/hooks/use-count-up";

const W = 320;
const H = 64;
const LO = 30;
const HI = 100;
const BASE = 70;

const yOf = (v: number) => H - ((Math.min(HI, Math.max(LO, v)) - LO) / (HI - LO)) * H;

/**
 * Raw delivery scores of the first generated orders, drawn as a line. It draws in once on
 * load and morphs to the new rows when noise or correlation change. No values are invented.
 */
export function HeroTrace({ values, noise }: { values: readonly number[]; noise: number }) {
  const gid = useId().replace(/:/g, "");
  const v = useTweenedSeries(values);
  if (v.length < 2) return null;
  const step = W / (v.length - 1);
  const line = v.map((y, i) => `${i ? "L" : "M"}${(i * step).toFixed(1)},${yOf(y).toFixed(1)}`).join("");
  const area = `${line}L${W},${H}L0,${H}Z`;

  return (
    <figure className="mt-4 animate-fade-up" style={{ animationDelay: "250ms" }}>
      <div className="flex items-baseline justify-between gap-3 text-[11px] text-muted-foreground">
        <figcaption className="min-w-0 truncate">Delivery score · first {values.length} synthetic orders</figcaption>
        <span className="shrink-0 font-mono tabular">noise {noise.toFixed(2)}×</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-1.5 block h-auto w-full overflow-visible" role="img" aria-label={`Line of delivery scores for the first ${values.length} synthetic orders, between ${LO} and ${HI} points.`}>
        <defs>
          <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" style={{ stopColor: "var(--primary)", stopOpacity: 0.22 }} />
            <stop offset="100%" style={{ stopColor: "var(--primary)", stopOpacity: 0 }} />
          </linearGradient>
        </defs>
        <line x1={0} x2={W} y1={yOf(BASE)} y2={yOf(BASE)} strokeDasharray="2 4" strokeWidth={0.75} className="stroke-muted-foreground/50" />
        <text x={W} y={yOf(BASE) - 3} textAnchor="end" className="fill-muted-foreground font-mono text-[7px]">
          base 70
        </text>
        <path d={area} fill={`url(#${gid})`} className="animate-fade-up" style={{ animationDelay: "900ms" }} />
        <path
          d={line}
          pathLength={1}
          fill="none"
          strokeWidth={1.25}
          strokeLinejoin="round"
          strokeLinecap="round"
          className="animate-line-draw stroke-primary"
          style={{ animationDelay: "300ms" }}
        />
      </svg>
    </figure>
  );
}
