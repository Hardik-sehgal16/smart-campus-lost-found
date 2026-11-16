import Section from './Section';
import { LockIcon, FingerprintIcon, ShieldIcon, UsersIcon } from '../Icons';

const POINTS = [
  {
    icon: FingerprintIcon,
    title: 'Ownership proof',
    body: 'Claims require a detail only the real owner would know — a scratch, the contents, a serial number.',
  },
  {
    icon: ShieldIcon,
    title: 'Security review',
    body: 'Campus security verifies every claim before an item is released. Nothing changes hands unchecked.',
  },
  {
    icon: UsersIcon,
    title: 'Role-based access',
    body: 'Students, security and admins see exactly what they should — no more, no less.',
  },
  {
    icon: LockIcon,
    title: 'Your data, contained',
    body: 'Reports stay within your campus. Accounts are protected with hashed passwords and signed sessions.',
  },
];

export default function TrustSection() {
  return (
    <Section
      id="trust"
      kicker="Trust & verification"
      title="Built so hand-offs are safe"
      subtitle="Finding the match is half the job. Getting the item back to the right person is the other half."
    >
      <div className="feature-grid">
        {POINTS.map(({ icon: Icon, title, body }) => (
          <div className="feature" key={title}>
            <div className="feature-ico">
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
