import { useEffect, useRef, useState } from 'react';

/**
 * Adds `.in` when the element enters the viewport (one-shot).
 *
 * Built to never leave content stuck hidden:
 *  - reveals immediately if already at/near the fold on mount
 *  - IntersectionObserver drives the nice staggered effect
 *  - a scroll listener + bounding-box check is a backup for fast scrolling
 *  - a 2.5s timer is an absolute safety net (content shows even if all else fails)
 */
export default function useInView({ margin = 0.12 } = {}) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || inView) return undefined;

    const nearViewport = () => {
      const r = el.getBoundingClientRect();
      return r.top < window.innerHeight * (1 + margin) && r.bottom > -80;
    };

    if (nearViewport()) {
      setInView(true);
      return undefined;
    }

    let done = false;
    const reveal = () => {
      if (done) return;
      done = true;
      setInView(true);
      cleanup();
    };

    let io;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        ([entry]) => entry.isIntersecting && reveal(),
        { rootMargin: `0px 0px ${Math.round(margin * 100)}% 0px` }
      );
      io.observe(el);
    }
    const onScroll = () => nearViewport() && reveal();
    window.addEventListener('scroll', onScroll, { passive: true });
    const safety = setTimeout(reveal, 2500);

    function cleanup() {
      io?.disconnect();
      window.removeEventListener('scroll', onScroll);
      clearTimeout(safety);
    }
    return cleanup;
  }, [inView, margin]);

  return [ref, inView];
}
