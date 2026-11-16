import { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const SocketContext = createContext(null);

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const MESSAGES = {
  'match:new': (p) => `New potential match found${p?.score ? ` (${Math.round(p.score * 100)}%)` : ''}.`,
  'match:confirmed': () => 'A match on one of your items was confirmed.',
  'claim:new': (p) => `New claim submitted${p?.itemTitle ? ` on "${p.itemTitle}"` : ''}.`,
  'claim:update': (p) => `A claim was ${p?.status || 'updated'}.`,
};

const LINKS = {
  'match:new': '/my-matches',
  'match:confirmed': '/my-matches',
  'claim:new': '/my-claims',
  'claim:update': '/my-claims',
};

export function SocketProvider({ children }) {
  const { token, user } = useAuth();
  const toast = useToast();
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (!token) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      setConnected(false);
      setNotifications([]);
      return undefined;
    }

    const socket = io(API_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', () => setConnected(false));

    Object.keys(MESSAGES).forEach((event) => {
      socket.on(event, (payload) => {
        const message = MESSAGES[event](payload);
        const entry = {
          id: `${event}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          event,
          message,
          link: LINKS[event] || '/',
          createdAt: new Date().toISOString(),
          read: false,
        };
        setNotifications((prev) => [entry, ...prev].slice(0, 30));
        toast.info(message);
      });
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, user?.id]);

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const clear = useCallback(() => setNotifications([]), []);

  const value = useMemo(
    () => ({
      socket: socketRef.current,
      connected,
      notifications,
      unreadCount: notifications.filter((n) => !n.read).length,
      markAllRead,
      clear,
    }),
    [connected, notifications, markAllRead, clear]
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export const useSocket = () => useContext(SocketContext) || { notifications: [], unreadCount: 0, connected: false, markAllRead: () => {}, clear: () => {} };
