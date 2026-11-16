import { useEffect, useRef, useState } from 'react';

/**
 * Animates 0 → `value` once `start` is true. Returns the current display number.
 * Respects prefers-reduced-motion (jumps straight to the value).
 */
export default function useCountUp(value, { duration = 1100, start = true } = {}) {
  const [n, setN] = useState(0);
  const raf = useRef(0);

  useEffect(() => {
    const target = Number(value) || 0;
    if (!start) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setN(target);
      return undefined;
    }
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setN(target * eased);
      if (p < 1) raf.current = requestAnimationFrame(tick);
      else setN(target);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [value, duration, start]);

  return n;
}
