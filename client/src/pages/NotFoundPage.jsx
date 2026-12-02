import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div
      style={{
        minHeight: '60vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        textAlign: 'center',
      }}
    >
      <div className="mono" style={{ fontSize: 48, fontWeight: 700, color: 'var(--accent-purple)' }}>
        404
      </div>
      <h1 style={{ fontSize: 20, fontWeight: 600 }}>Page not found</h1>
      <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
        The route you requested does not exist in this BugTrace workspace.
      </p>
      <Link to="/" className="btn btn-primary">
        Back to Dashboard
      </Link>
    </div>
  );
}
