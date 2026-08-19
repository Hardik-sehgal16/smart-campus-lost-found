import { InboxIcon } from './Icons';

export default function EmptyState({ icon: Icon = InboxIcon, title, subtitle, action }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        <Icon width={30} height={30} />
      </div>
      <h3>{title}</h3>
      {subtitle && <p className="muted">{subtitle}</p>}
      {action}
    </div>
  );
}
