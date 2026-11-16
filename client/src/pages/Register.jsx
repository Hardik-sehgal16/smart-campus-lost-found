import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ShieldIcon, SparklesIcon, UsersIcon, CompassIcon } from '../components/Icons';

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const created = await register(form.name, form.email, form.password);
      toast.success(`Account created — welcome, ${created.name.split(' ')[0]}!`);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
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
        <h2>Join the campus lost &amp; found network.</h2>
        <p>Create an account to report items, submit claims, and get matched automatically.</p>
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
          <h2>Create an account</h2>
          <p className="muted">Sign up with your campus email to get started.</p>
          {error && <div className="alert alert-error">{error}</div>}
          <label>
            Name
            <input type="text" name="name" value={form.name} onChange={handleChange} required autoFocus />
          </label>
          <label>
            Email
            <input type="email" name="email" value={form.email} onChange={handleChange} required />
          </label>
          <p className="muted small">
            Campus security staff sign up with a <code>@security.com</code> address, admins with{' '}
            <code>@admin.com</code> — everyone else gets a standard student account.
          </p>
          <label>
            Password
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              minLength={6}
              required
            />
          </label>
          <button className="btn btn-primary btn-block btn-lg" type="submit" disabled={submitting}>
            {submitting ? 'Creating account…' : 'Sign up'}
          </button>
          <p className="muted small center">
            Already have an account? <Link to="/login">Log in</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
