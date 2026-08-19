import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PlusIcon, ClipboardIcon, SparklesIcon, ShieldIcon, LogOutIcon } from './Icons';

export default function Navbar() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.info('Logged out');
    navigate('/login');
  };

  const linkClass = ({ isActive }) => `nav-link${isActive ? ' active' : ''}`;

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="brand">
          <span className="brand-mark">🎒</span>
          <span>Campus Lost &amp; Found</span>
        </NavLink>
        <nav className="nav-links">
          <NavLink to="/" end className={linkClass}>
            Browse
          </NavLink>
          {user && (
            <NavLink to="/report" className={linkClass}>
              <PlusIcon width={15} height={15} /> Report Item
            </NavLink>
          )}
          {user && (
            <NavLink to="/my-claims" className={linkClass}>
              <ClipboardIcon width={15} height={15} /> My Claims
            </NavLink>
          )}
          {user && (
            <NavLink to="/my-matches" className={linkClass}>
              <SparklesIcon width={15} height={15} /> My Matches
            </NavLink>
          )}
          {user && user.role === 'admin' && (
            <NavLink to="/admin" className={linkClass}>
              <ShieldIcon width={15} height={15} /> Admin
            </NavLink>
          )}
        </nav>
        <div className="nav-auth">
          {user ? (
            <>
              <span className="user-chip">
                <span className="avatar">{user.name.charAt(0).toUpperCase()}</span>
                {user.name}
                <span className={`role-badge role-${user.role}`}>{user.role}</span>
              </span>
              <button className="btn btn-ghost btn-icon" onClick={handleLogout} title="Log out">
                <LogOutIcon width={16} height={16} />
              </button>
            </>
          ) : (
            <>
              <NavLink className="btn btn-ghost" to="/login">
                Login
              </NavLink>
              <NavLink className="btn btn-primary" to="/register">
                Sign up
              </NavLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
