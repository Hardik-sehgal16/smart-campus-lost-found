import { useEffect, useRef } from 'react';

/**
 * Pointer-driven 3D tilt. Attach the returned ref to an element that has
 * `transform-style: preserve-3d` and reads the CSS custom properties below.
 *
 * Sets on the element:
 *   --tilt-x / --tilt-y   rotation in deg (clamped)
 *   --tilt-lift           px the card rises on hover
 *   --px / --py           pointer position 0–100% (for a glare/sheen layer)
 *   [data-tilting]        present while the pointer is over the element
 *
 * Respects `prefers-reduced-motion` (no-op) and is rAF-batched.
 */
export default function useTilt({ max = 7, lift = 10, scale = 1 } = {}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    if (window.matchMedia('(hover: none)').matches) return undefined;

    let raf = 0;
    let rect = null;

    const apply = (px, py) => {
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const dx = (px - cx) / cx; // -1 .. 1
      const dy = (py - cy) / cy;
      el.style.setProperty('--tilt-y', `${(dx * max).toFixed(2)}deg`);
      el.style.setProperty('--tilt-x', `${(-dy * max).toFixed(2)}deg`);
      el.style.setProperty('--px', `${((px / rect.width) * 100).toFixed(1)}%`);
      el.style.setProperty('--py', `${((py / rect.height) * 100).toFixed(1)}%`);
    };

    const onEnter = () => {
      rect = el.getBoundingClientRect();
      el.dataset.tilting = 'true';
      el.style.setProperty('--tilt-lift', `${lift}px`);
      el.style.setProperty('--tilt-scale', String(scale));
    };
    const onMove = (e) => {
      if (!rect) rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => apply(x, y));
    };
    const onLeave = () => {
      cancelAnimationFrame(raf);
      delete el.dataset.tilting;
      el.style.setProperty('--tilt-x', '0deg');
      el.style.setProperty('--tilt-y', '0deg');
      el.style.setProperty('--tilt-lift', '0px');
      el.style.setProperty('--tilt-scale', '1');
    };

    el.addEventListener('pointerenter', onEnter);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointerenter', onEnter);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, [max, lift, scale]);

  return ref;
}
