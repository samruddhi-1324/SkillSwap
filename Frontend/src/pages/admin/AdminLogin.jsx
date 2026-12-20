import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ShieldIcon } from '../../components/common/Icons';

export function AdminLogin() {
  const { loginAdmin } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Admin email and password are required.');
      return;
    }
    setSubmitting(true);
    try {
      await loginAdmin({ email: email.trim(), password });
    } catch (err) {
      setError(err.message || 'Admin login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        backgroundColor: 'var(--bg-page)',
      }}
    >
      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: 420,
          padding: '28px 30px',
          borderRadius: 16,
        }}
      >
        <div className="stat-icon" style={{ marginBottom: 14 }}>
          <ShieldIcon size={20} />
        </div>
        <h1 style={{ margin: '0 0 6px', fontSize: 24, fontWeight: 700 }}>
          SkillSwap Admin Portal
        </h1>
        <p style={{ margin: '0 0 18px', color: 'var(--text-muted)', fontSize: 14 }}>
          Restricted to administrators. Sign in with an ADMIN account.
        </p>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label">Admin email</label>
            <input
              type="email"
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@yourdomain.com"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
            />
          </div>

          {error && (
            <div className="form-error" style={{ marginBottom: 12 }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
            style={{ width: '100%', padding: '12px 16px' }}
          >
            {submitting ? 'Signing in...' : 'Sign in to Admin Panel'}
          </button>
        </form>
      </div>
    </div>
  );
}
