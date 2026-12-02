import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "./use-reduced-motion";

const ease = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Animates a number from its previous value to `target` when the input changes. Always starts at
 * the target, so server and client render the real value, and jumps straight to the target when
 * reduced motion is requested.
 */
export function useCountUp(target: number, duration = 550): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(target);
  const current = useRef(target);

  useEffect(() => {
    // Jump straight to the target when motion is off or the tab is hidden (rAF would stall mid-count).
    const hidden = typeof document !== "undefined" && document.visibilityState === "hidden";
    if (reduced || hidden || !Number.isFinite(target) || !Number.isFinite(current.current)) {
      current.current = target;
      setValue(target);
      return;
    }
    const begin = current.current;
    if (begin === target) return;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const v = begin + (target - begin) * ease(t);
      current.current = v;
      setValue(v);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, reduced]);

  return value;
}

/**
 * Tweens every point of a series from its previous values to the new ones (same length),
 * so a line chart morphs instead of jumping. Instant under reduced motion or a length change.
 */
export function useTweenedSeries(target: readonly number[], duration = 500): readonly number[] {
  const reduced = useReducedMotion();
  const [value, setValue] = useState<readonly number[]>(target);
  const current = useRef<readonly number[]>(target);

  useEffect(() => {
    const begin = current.current;
    if (reduced || begin.length !== target.length) {
      current.current = target;
      setValue(target);
      return;
    }
    if (begin.every((v, i) => v === target[i])) return;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = ease(Math.min(1, (now - start) / duration));
      const v = target.map((y, i) => (begin[i] ?? y) + (y - (begin[i] ?? y)) * t);
      current.current = v;
      setValue(v);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, reduced]);

  return value;
}
