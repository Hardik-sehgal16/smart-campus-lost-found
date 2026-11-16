import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import { BellIcon } from './Icons';

const timeAgo = (iso) => {
  const secs = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (secs < 60) return 'just now';
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`;
  return `${Math.floor(secs / 86400)}d ago`;
};

export default function NotificationBell() {
  const { notifications, unreadCount, markAllRead, clear, connected } = useSocket();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const toggle = () => {
    setOpen((o) => {
      if (!o && unreadCount) markAllRead();
      return !o;
    });
  };

  return (
    <div className="notif" ref={ref}>
      <button
        className="icon-btn notif-trigger"
        onClick={toggle}
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
        title={connected ? 'Notifications' : 'Notifications (reconnecting…)'}
      >
        <BellIcon width={16} height={16} />
        {unreadCount > 0 && <span className="notif-dot">{unreadCount > 9 ? '9+' : unreadCount}</span>}
        {!connected && <span className="notif-offline" aria-hidden="true" />}
      </button>

      {open && (
        <div className="notif-panel" role="menu">
          <div className="notif-panel-head">
            <strong>Notifications</strong>
            {notifications.length > 0 && (
              <button className="link-button" onClick={clear}>
                Clear
              </button>
            )}
          </div>
          {notifications.length === 0 ? (
            <p className="notif-empty muted small">
              {connected ? "You're all caught up." : 'Waiting for a live connection…'}
            </p>
          ) : (
            <ul className="notif-list">
              {notifications.map((n) => (
                <li key={n.id}>
                  <button
                    className="notif-item"
                    onClick={() => {
                      setOpen(false);
                      navigate(n.link);
                    }}
                  >
                    <span>{n.message}</span>
                    <span className="notif-time muted small">{timeAgo(n.createdAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
