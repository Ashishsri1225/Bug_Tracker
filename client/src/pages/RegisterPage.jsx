import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/formatters';

export function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    jobTitle: '',
    password: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(form);
      toast.success('Account created! Welcome to BugTrace.');
      navigate('/');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div>
        <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>Create your BugTrace account</h1>
        <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          Collaborate with your engineering team in seconds.
        </p>
      </div>

      {error && (
        <div
          style={{
            padding: '10px 12px',
            borderRadius: 'var(--radius-sm)',
            background: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            color: '#fca5a5',
            fontSize: 13,
          }}
        >
          {error}
        </div>
      )}

      <div className="form-group">
        <label className="form-label">Full Name *</label>
        <input
          className="input"
          required
          placeholder="Ada Lovelace"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
      </div>

      <div className="form-group">
        <label className="form-label">Work Email *</label>
        <input
          type="email"
          className="input"
          required
          placeholder="ada@company.com"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
      </div>

      <div className="form-group">
        <label className="form-label">Role / Title</label>
        <input
          className="input"
          placeholder="e.g. Full-Stack Engineer, QA Lead"
          value={form.jobTitle}
          onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
        />
      </div>

      <div className="form-group">
        <label className="form-label">Password *</label>
        <input
          type="password"
          className="input"
          required
          minLength={6}
          placeholder="At least 6 characters"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
      </div>

      <button type="submit" className="btn btn-primary" disabled={submitting} style={{ marginTop: 4 }}>
        {submitting ? 'Creating account...' : 'Create Account'}
      </button>

      <div style={{ fontSize: 13, color: 'var(--text-secondary)', textAlign: 'center' }}>
        Already have an account?{' '}
        <Link to="/login" style={{ color: 'var(--accent-cyan)', fontWeight: 500 }}>
          Sign in
        </Link>
      </div>
    </form>
  );
}
