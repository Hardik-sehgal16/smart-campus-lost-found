import Section from './Section';
import { CpuIcon, TargetIcon, SparklesIcon } from '../Icons';

const WEIGHTS = [
  ['Category', 30],
  ['Description', 25],
  ['Location', 20],
  ['Colour', 10],
  ['Date proximity', 10],
  ['Brand', 5],
];

export default function AiExplainer() {
  return (
    <Section
      id="ai"
      kicker="The engine"
      title="Matching that actually explains itself"
      subtitle="Every match ships with a score and a plain-English reason — no black box."
    >
      <div className="feature-grid" style={{ marginBottom: '2.5rem' }}>
        <div className="feature">
          <div className="feature-ico">
            <CpuIcon width={20} height={20} />
          </div>
          <h3>Weighted scoring</h3>
          <p>
            Six signals are combined into a single 0–100 score. Category and description carry the
            most weight; colour, time and brand refine it.
          </p>
        </div>
        <div className="feature">
          <div className="feature-ico">
            <TargetIcon width={20} height={20} />
          </div>
          <h3>Ranked candidates</h3>
          <p>
            Only opposite-type reports above your threshold are surfaced, best first, so you review a
            shortlist — not a haystack.
          </p>
        </div>
        <div className="feature">
          <div className="feature-ico">
            <SparklesIcon width={20} height={20} />
          </div>
          <h3>Always available</h3>
          <p>
            A local fallback engine mirrors the AI service, so matching keeps working even when the
            model is offline.
          </p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 620, margin: '0 auto' }}>
        <h3 style={{ marginBottom: '0.4rem' }}>How the score is built</h3>
        <p className="muted small" style={{ marginBottom: '1.2rem' }}>
          Contribution of each signal to the final match score.
        </p>
        <div className="weights">
          {WEIGHTS.map(([label, w]) => (
            <div className="weight-row" key={label}>
              <span>{label}</span>
              <span className="bar">
                <i style={{ width: `${w * 2.6}%` }} />
              </span>
              <b>{w}%</b>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}
