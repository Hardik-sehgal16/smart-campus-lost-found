import { useEffect, useRef, useState } from 'react';
import { MapPinIcon, ClockIcon, CategoryIcon, ImageIcon } from '../Icons';

const PARTICLES = Array.from({ length: 14 }, (_, i) => ({
  left: `${6 + (i * 6.4) % 88}%`,
  delay: `${(i * 0.7) % 6}s`,
  dur: `${5 + (i % 5)}s`,
}));

/**
 * The hero's "AI matching" story: Lost item → analysis → score → Found item.
 * The score gauge counts up when the component mounts / re-enters view.
 */
export default function AiMatchFlow() {
  const [score, setScore] = useState(0);
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const run = () => {
      if (reduce) return setScore(94);
      let v = 0;
      const id = setInterval(() => {
        v += 2;
        setScore(v);
        if (v >= 94) clearInterval(id);
      }, 22);
      return () => clearInterval(id);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          run();
          io.disconnect();
        }
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="aiflow" ref={ref}>
      <svg width="0" height="0" aria-hidden="true">
        <defs>
          <linearGradient id="gaugeGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#5b8cff" />
            <stop offset="1" stopColor="#35dfe0" />
          </linearGradient>
        </defs>
      </svg>

      <div className="aiflow-particles" aria-hidden="true">
        {PARTICLES.map((p, i) => (
          <i key={i} style={{ left: p.left, animationDelay: p.delay, animationDuration: p.dur }} />
        ))}
      </div>

      <div className="aiflow-node is-lost">
        <span className="thumb">
          <ImageIcon width={20} height={20} />
        </span>
        <div>
          <span className="lbl">Lost</span>
          <strong>Black AirPods Pro</strong>
          <div className="meta">
            <span><MapPinIcon width={12} height={12} /> Library</span>
            <span><ClockIcon width={12} height={12} /> 2h ago</span>
            <span><CategoryIcon category="electronics" width={12} height={12} /> Electronics</span>
          </div>
        </div>
      </div>

      <div className="aiflow-connector">
        <span>analysing</span>
      </div>

      <div className="aiflow-brain">
        <span className="dots">
          <i /><i /><i />
        </span>
        <div>
          <strong style={{ fontSize: '0.9rem' }}>AI matching engine</strong>
          <span className="muted small">category · text · location · colour · time</span>
        </div>
      </div>

      <div className="aiflow-score">
        <div className="gauge" style={{ '--v': score }}>
          <svg viewBox="0 0 100 100">
            <circle className="track" cx="50" cy="50" r="42" />
            <circle className="fill" cx="50" cy="50" r="42" />
          </svg>
          <b>{score}%</b>
        </div>
        <div className="label">
          <strong>Strong match found</strong>
          <span>visual + metadata similarity</span>
        </div>
      </div>

      <div className="aiflow-connector">
        <span>match</span>
      </div>

      <div className="aiflow-node is-found">
        <span className="thumb">
          <ImageIcon width={20} height={20} />
        </span>
        <div>
          <span className="lbl">Found</span>
          <strong>AirPods — handed to security</strong>
          <div className="meta">
            <span><MapPinIcon width={12} height={12} /> Library desk</span>
            <span><ClockIcon width={12} height={12} /> 40m ago</span>
          </div>
        </div>
      </div>
    </div>
  );
}
