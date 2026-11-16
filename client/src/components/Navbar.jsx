import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import NotificationBell from './NotificationBell';
import {
  CompassIcon,
  PlusIcon,
  ClipboardIcon,
  SparklesIcon,
  ShieldIcon,
  LayoutIcon,
  LogOutIcon,
  SunIcon,
  MoonIcon,
  MenuIcon,
  XIcon,
  ChevronDownIcon,
  SearchIcon,
} from './Icons';

const NAV = [
  { to: '/', label: 'Home', end: true, icon: CompassIcon, always: true },
  { to: '/browse', label: 'Browse', icon: SearchIcon, always: true },
  { to: '/report', label: 'Report Item', icon: PlusIcon, auth: true },
  { to: '/my-claims', label: 'My Claims', icon: ClipboardIcon, auth: true },
  { to: '/my-matches', label: 'My Matches', icon: SparklesIcon, auth: true },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setSheetOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const handleLogout = () => {
    logout();
    toast.info('Signed out');
    navigate('/login');
  };

  const links = NAV.filter((l) => l.always || (l.auth && user));
  const linkClass = ({ isActive }) => `nav-link${isActive ? ' active' : ''}`;

  return (
    <header className="site-nav" data-scrolled={scrolled || undefined}>
      <div className="nav-shell">
        <NavLink to="/" className="brand">
          <span className="brand-mark">
            <CompassIcon />
          </span>
          <span>Reclaim</span>
        </NavLink>

        <nav className="nav-links">
          {links.map(({ to, label, end, icon: Icon }) => (
            <NavLink key={to} to={to} end={end} className={linkClass}>
              <Icon width={14} height={14} /> {label}
            </NavLink>
          ))}
        </nav>

        <div className="nav-actions">
          <button
            className="icon-btn theme-toggle"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? <SunIcon width={16} height={16} /> : <MoonIcon width={16} height={16} />}
          </button>

          {user ? (
            <>
              <NotificationBell />
              <div className="nav-profile" ref={menuRef}>
                <button className="profile-trigger" onClick={() => setMenuOpen((o) => !o)}>
                  <span className="avatar">{user.name.charAt(0).toUpperCase()}</span>
                  <span className="profile-name">{user.name.split(' ')[0]}</span>
                  <ChevronDownIcon width={14} height={14} />
                </button>
                {menuOpen && (
                  <div className="menu">
                    <div className="menu-head">
                      <span className="avatar avatar-lg">{user.name.charAt(0).toUpperCase()}</span>
                      <div>
                        <strong>{user.name}</strong>
                        <span className={`role-badge role-${user.role}`}>{user.role}</span>
                      </div>
                    </div>
                    <button className="menu-item" onClick={() => navigate('/dashboard')}>
                      <LayoutIcon width={16} height={16} /> Dashboard
                    </button>
                    <button className="menu-item" onClick={() => navigate('/my-claims')}>
                      <ClipboardIcon width={16} height={16} /> My Claims
                    </button>
                    <button className="menu-item" onClick={() => navigate('/my-matches')}>
                      <SparklesIcon width={16} height={16} /> My Matches
                    </button>
                    {(user.role === 'security' || user.role === 'admin') && (
                      <button className="menu-item" onClick={() => navigate('/security')}>
                        <ShieldIcon width={16} height={16} /> Security
                      </button>
                    )}
                    {user.role === 'admin' && (
                      <button className="menu-item" onClick={() => navigate('/admin')}>
                        <ShieldIcon width={16} height={16} /> Admin
                      </button>
                    )}
                    <div className="menu-sep" />
                    <button className="menu-item" onClick={handleLogout}>
                      <LogOutIcon width={16} height={16} /> Sign out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <NavLink className="btn btn-ghost btn-sm" to="/login">
                Log in
              </NavLink>
              <NavLink className="btn btn-primary btn-sm" to="/register">
                Get started
              </NavLink>
            </>
          )}

          <button
            className="icon-btn nav-burger"
            onClick={() => setSheetOpen((o) => !o)}
            aria-label={sheetOpen ? 'Close menu' : 'Open menu'}
          >
            {sheetOpen ? <XIcon width={18} height={18} /> : <MenuIcon width={18} height={18} />}
          </button>
        </div>
      </div>

      {sheetOpen && (
        <div className="nav-sheet">
          {links.map(({ to, label, end, icon: Icon }) => (
            <NavLink key={to} to={to} end={end} className={linkClass} onClick={() => setSheetOpen(false)}>
              <Icon width={16} height={16} /> {label}
            </NavLink>
          ))}
          {user && (
            <NavLink to="/dashboard" className={linkClass} onClick={() => setSheetOpen(false)}>
              <LayoutIcon width={16} height={16} /> Dashboard
            </NavLink>
          )}
          {(user?.role === 'security' || user?.role === 'admin') && (
            <NavLink to="/security" className={linkClass} onClick={() => setSheetOpen(false)}>
              <ShieldIcon width={16} height={16} /> Security
            </NavLink>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={linkClass} onClick={() => setSheetOpen(false)}>
              <ShieldIcon width={16} height={16} /> Admin
            </NavLink>
          )}
          <div className="nav-sheet-actions">
            {user ? (
              <button className="btn btn-ghost btn-block" onClick={handleLogout}>
                <LogOutIcon width={16} height={16} /> Sign out
              </button>
            ) : (
              <>
                <NavLink className="btn btn-ghost btn-block" to="/login">
                  Log in
                </NavLink>
                <NavLink className="btn btn-primary btn-block" to="/register">
                  Get started
                </NavLink>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
