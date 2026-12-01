import { useEffect, useId, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { useTweenedSeries } from "@/hooks/use-count-up";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

const W = 320;
const H = 64;
const LO = 30;
const HI = 100;
const BASE = 70;
/** One pass along the trace, then a short rest at the end before the next pass. */
const PASS_MS = 7000;
const REST_MS = 900;
const START_DELAY_MS = 1400;
const TRAIL = 72;

const yOf = (v: number) => H - ((Math.min(HI, Math.max(LO, v)) - LO) / (HI - LO)) * H;

/** Position along the drawn polyline at progress t ∈ [0, 1], interpolated between real points. */
function pointAt(v: readonly number[], t: number) {
  const n = v.length;
  const fx = Math.min(n - 1, Math.max(0, t * (n - 1)));
  const i = Math.floor(fx);
  const a = v[i] ?? 0;
  const b = v[Math.min(n - 1, i + 1)] ?? a;
  const value = a + (b - a) * (fx - i);
  return { x: (fx / (n - 1)) * W, y: yOf(value), index: Math.round(fx), value };
}

/**
 * Raw delivery scores of the first generated orders, drawn as a line that morphs when noise or
 * correlation change. A small luminous marker travels along the line and reads out the synthetic
 * value it passes. Decorative: it pauses off-screen or on request and is static under reduced motion.
 */
export function HeroTrace({ values, noise }: { values: readonly number[]; noise: number }) {
  const uid = useId().replace(/:/g, "");
  const v = useTweenedSeries(values);
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [onScreen, setOnScreen] = useState(true);

  const series = useRef(v);
  series.current = v;
  const figRef = useRef<HTMLElement>(null);
  const dotRef = useRef<SVGGElement>(null);
  const scanRef = useRef<SVGLineElement>(null);
  const trailRef = useRef<SVGRectElement>(null);
  const readRef = useRef<HTMLSpanElement>(null);
  // Progress survives pause/resume so the marker continues where it stopped.
  const elapsed = useRef(-START_DELAY_MS);

  const moving = !reduced && !paused && onScreen;

  useEffect(() => {
    const el = figRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => setOnScreen(entries.some((e) => e.isIntersecting)));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const place = (t: number, visible: boolean) => {
      const s = series.current;
      if (s.length < 2) return;
      const p = pointAt(s, t);
      dotRef.current?.setAttribute("transform", `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})`);
      dotRef.current?.setAttribute("opacity", visible ? "1" : "0");
      scanRef.current?.setAttribute("x1", p.x.toFixed(2));
      scanRef.current?.setAttribute("x2", p.x.toFixed(2));
      scanRef.current?.setAttribute("opacity", visible ? "1" : "0");
      trailRef.current?.setAttribute("x", (p.x - TRAIL).toFixed(2));
      trailRef.current?.setAttribute("opacity", visible ? "1" : "0");
      if (readRef.current) {
        readRef.current.textContent = visible
          ? `order ${String(p.index + 1).padStart(2, "0")} · ${p.value.toFixed(1)} pts`
          : `order 01 · ${(s[0] ?? 0).toFixed(1)} pts`;
      }
    };

    if (reduced) {
      // Static: marker rests on the last real point, nothing moves.
      place(1, true);
      return;
    }
    if (!moving) {
      const e = elapsed.current;
      place(e < 0 ? 0 : Math.min(1, (e % (PASS_MS + REST_MS)) / PASS_MS), e >= 0);
      return;
    }

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      elapsed.current += Math.min(100, now - last);
      last = now;
      const e = elapsed.current;
      if (e < 0) place(0, false);
      else place(Math.min(1, (e % (PASS_MS + REST_MS)) / PASS_MS), true);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [moving, reduced]);

  if (v.length < 2) return null;
  const step = W / (v.length - 1);
  const line = v.map((y, i) => `${i ? "L" : "M"}${(i * step).toFixed(1)},${yOf(y).toFixed(1)}`).join("");
  const area = `${line}L${W},${H}L0,${H}Z`;
  const first = v[0] ?? 0;

  return (
    <figure ref={figRef} className="rounded-xl border border-border bg-card/70 p-4 shadow-panel backdrop-blur-sm" data-testid="hero-signal">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <p className="inline-flex min-w-0 items-center gap-2 font-mono text-[11px] tracking-widest text-primary uppercase">
          <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-primary" />
          <span>Synthetic sample · interactive analysis</span>
        </p>
        {reduced ? (
          <span className="max-w-[9rem] shrink-0 text-right text-[11px] leading-tight text-muted-foreground sm:max-w-none">Motion off (reduced-motion setting)</span>
        ) : (
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-pressed={paused}
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
          >
            {paused ? <Play aria-hidden className="size-3" /> : <Pause aria-hidden className="size-3" />}
            <span className="sr-only sm:not-sr-only">{paused ? "Resume motion" : "Pause motion"}</span>
          </button>
        )}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mt-3 block h-auto w-full overflow-visible"
        role="img"
        aria-label={`Line of delivery scores for the first ${values.length} synthetic orders, between ${LO} and ${HI} points. A decorative marker traces the line; it is not live data.`}
      >
        <defs>
          <linearGradient id={`${uid}-area`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" style={{ stopColor: "var(--primary)", stopOpacity: 0.22 }} />
            <stop offset="100%" style={{ stopColor: "var(--primary)", stopOpacity: 0 }} />
          </linearGradient>
          <linearGradient id={`${uid}-fade`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="white" stopOpacity={0} />
            <stop offset="100%" stopColor="white" stopOpacity={1} />
          </linearGradient>
          <mask id={`${uid}-trail`} maskUnits="userSpaceOnUse" x={-TRAIL} y={-8} width={W + TRAIL * 2} height={H + 16}>
            <rect ref={trailRef} x={-TRAIL} y={-8} width={TRAIL} height={H + 16} fill={`url(#${uid}-fade)`} opacity={0} />
          </mask>
          <radialGradient id={`${uid}-glow`}>
            <stop offset="0%" style={{ stopColor: "var(--primary)", stopOpacity: 0.55 }} />
            <stop offset="100%" style={{ stopColor: "var(--primary)", stopOpacity: 0 }} />
          </radialGradient>
        </defs>
        <line x1={0} x2={W} y1={yOf(BASE)} y2={yOf(BASE)} strokeDasharray="2 4" strokeWidth={0.75} className="stroke-muted-foreground/50" />
        <text x={W} y={yOf(BASE) - 3} textAnchor="end" className="fill-muted-foreground font-mono text-[7px]">
          base 70
        </text>
        <path d={area} fill={`url(#${uid}-area)`} className="animate-fade-up" style={{ animationDelay: "900ms" }} />
        <path
          d={line}
          pathLength={1}
          fill="none"
          strokeWidth={1.25}
          strokeLinejoin="round"
          strokeLinecap="round"
          className="animate-line-draw stroke-primary/80"
          style={{ animationDelay: "300ms" }}
        />
        <line ref={scanRef} x1={0} x2={0} y1={-4} y2={H} strokeWidth={0.6} className="stroke-primary/40" opacity={0} />
        <path d={line} fill="none" strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" className="stroke-primary" mask={`url(#${uid}-trail)`} />
        <g ref={dotRef} transform={`translate(0 ${yOf(first).toFixed(2)})`} opacity={0} data-testid="hero-signal-marker">
          <circle r={9} fill={`url(#${uid}-glow)`} />
          <circle r={2.6} className="fill-primary" />
          <circle r={1.1} className="fill-foreground" />
        </g>
      </svg>

      <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 text-[11px] text-muted-foreground">
        <figcaption className="min-w-0">
          Delivery score · first {values.length} generated orders · not live data
        </figcaption>
        <span aria-hidden className="shrink-0 font-mono tabular">
          <span ref={readRef}>order 01 · {first.toFixed(1)} pts</span>
          <span className="hidden sm:inline"> · noise {noise.toFixed(2)}×</span>
        </span>
      </div>
    </figure>
  );
}
