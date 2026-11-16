import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ShieldIcon, SparklesIcon, UsersIcon, CompassIcon } from '../components/Icons';

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedIn = await login(form.email, form.password);
      toast.success(`Welcome back, ${loggedIn.name.split(' ')[0]}!`);
      navigate(location.state?.from || '/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="split-auth">
      <div className="split-auth-panel">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <CompassIcon />
          </span>
          <span>Reclaim</span>
        </Link>
        <h2>Reuniting people with what matters.</h2>
        <p>Sign in to report items, track claims, and let the AI matching engine do the searching for you.</p>
        <ul className="feature-list">
          <li>
            <SparklesIcon width={17} height={17} /> Smart AI-based match scoring
          </li>
          <li>
            <ShieldIcon width={17} height={17} /> Security-verified claim reviews
          </li>
          <li>
            <UsersIcon width={17} height={17} /> Built for the whole campus community
          </li>
        </ul>
      </div>
      <div className="split-auth-form">
        <form className="auth-card" onSubmit={handleSubmit}>
          <h2>Welcome back</h2>
          <p className="muted">Log in to report or claim items.</p>
          {error && <div className="alert alert-error">{error}</div>}
          <label>
            Email
            <input type="email" name="email" value={form.email} onChange={handleChange} required autoFocus />
          </label>
          <label>
            Password
            <input type="password" name="password" value={form.password} onChange={handleChange} required />
          </label>
          <button className="btn btn-primary btn-block btn-lg" type="submit" disabled={submitting}>
            {submitting ? 'Logging in…' : 'Log in'}
          </button>
          <p className="muted small center">
            Don't have an account? <Link to="/register">Sign up</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
