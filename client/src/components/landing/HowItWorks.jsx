import Section from './Section';
import { PlusIcon, SparklesIcon, ShieldIcon } from '../Icons';

const STEPS = [
  {
    n: '01',
    cls: 'how-step-1',
    icon: PlusIcon,
    title: 'Report it',
    body: 'Snap a photo, add a line of description, pick a location and time. Thirty seconds, done.',
  },
  {
    n: '02',
    cls: 'how-step-2',
    icon: SparklesIcon,
    title: 'AI matches it',
    body: 'The engine scores every opposite report on category, text, location, colour and date — and ranks the best pairings.',
  },
  {
    n: '03',
    cls: 'how-step-3',
    icon: ShieldIcon,
    title: 'Verify & reunite',
    body: 'Prove ownership with a detail only you would know. Campus security signs off and the item changes hands safely.',
  },
];

export default function HowItWorks() {
  return (
    <Section
      id="how"
      kicker="How it works"
      title="Three steps to a reunion"
      subtitle="No lost-property desk queues. No group-chat broadcasts. Just report and let the system work."
    >
      <div className="how-it-works">
        {STEPS.map(({ n, cls, icon: Icon, title, body }) => (
          <div className="how-step" key={n}>
            <span className="step-no">{n}</span>
            <div className={`how-step-icon ${cls}`}>
              <Icon width={20} height={20} />
            </div>
            <h3>{title}</h3>
            <p>{body}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}
