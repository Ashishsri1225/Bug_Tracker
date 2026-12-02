import { Outlet, Navigate } from 'react-router-dom';
import { Bug } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AuthLayout() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="auth-shell">
        <div style={{ color: 'var(--text-secondary)' }}>Loading BugTrace...</div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 22 }}>
          <div className="brand-mark">
            <Bug size={18} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 18 }}>BugTrace</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', letterSpacing: '0.05em' }}>
              FIND. TRACK. FIX. SHIP.
            </div>
          </div>
        </div>
        <Outlet />
      </div>
    </div>
  );
}
