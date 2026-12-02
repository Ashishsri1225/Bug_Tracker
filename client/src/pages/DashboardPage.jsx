import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderKanban,
  Bug,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Flame,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { dashboardService } from '../services/analyticsService';
import { PageSkeleton } from '../components/ui/Skeleton';
import { StatusBadge, PriorityBadge } from '../components/ui/Badges';
import { Avatar } from '../components/ui/Avatar';
import { EmptyState } from '../components/ui/EmptyState';
import { CHART_PALETTE } from '../utils/constants';
import { formatRelativeTime } from '../utils/formatters';

export function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    dashboardService
      .get()
      .then((res) => setData(res.dashboard))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;
  if (error) {
    return (
      <div className="card" style={{ color: '#fca5a5' }}>
        {error}
      </div>
    );
  }

  const { summary, charts, projectProgress, recentIssues, recentActivity } = data;

  const kpis = [
    { label: 'Total Projects', value: summary.totalProjects, icon: FolderKanban, color: '#8b5cf6' },
    { label: 'Total Issues', value: summary.totalIssues, icon: Bug, color: '#3b82f6' },
    { label: 'Open Issues', value: summary.openIssues, icon: AlertTriangle, color: '#06b6d4' },
    { label: 'In Progress', value: summary.inProgressIssues, icon: Clock, color: '#f59e0b' },
    { label: 'Resolved', value: summary.resolvedIssues, icon: CheckCircle2, color: '#10b981' },
    { label: 'Critical Open', value: summary.criticalIssues, icon: Flame, color: '#ef4444' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Engineering Dashboard</h1>
          <p className="page-subtitle">Real-time overview across all your BugTrace projects.</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Link to="/projects" className="btn btn-secondary">
            View Projects
          </Link>
          <Link to="/issues" className="btn btn-primary">
            All Issues <ArrowRight size={15} />
          </Link>
        </div>
      </div>

      <div className="kpi-grid">
        {kpis.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="kpi-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span className="kpi-label">{label}</span>
              <Icon size={16} color={color} />
            </div>
            <div className="kpi-value">{value}</div>
          </div>
        ))}
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <span className="card-title">Issues by Status</span>
          </div>
          {charts.byStatus.length === 0 ? (
            <EmptyState title="No issue data yet" description="Create an issue to see status distribution." />
          ) : (
            <div style={{ width: '100%', height: 240 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={charts.byStatus}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    {charts.byStatus.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_PALETTE[idx % CHART_PALETTE.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: '#161a26',
                      border: '1px solid #2e3448',
                      borderRadius: 8,
                      color: '#f1f5f9',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">Issues by Priority</span>
          </div>
          {charts.byPriority.length === 0 ? (
            <EmptyState title="No priority data yet" description="Report issues to track priority breakdown." />
          ) : (
            <div style={{ width: '100%', height: 240 }}>
              <ResponsiveContainer>
                <BarChart data={charts.byPriority}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#222635" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      background: '#161a26',
                      border: '1px solid #2e3448',
                      borderRadius: 8,
                      color: '#f1f5f9',
                    }}
                  />
                  <Bar dataKey="value" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Project Resolution Progress</span>
          <Link to="/projects" style={{ fontSize: 12, color: 'var(--accent-cyan)' }}>
            Manage projects
          </Link>
        </div>
        {projectProgress.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No projects yet"
            description="Create your first project to start tracking issues and team velocity."
            action={
              <Link to="/projects" className="btn btn-primary btn-sm">
                Go to Projects
              </Link>
            }
          />
        ) : (
          <div className="grid-3">
            {projectProgress.map((p) => (
              <Link
                key={p._id}
                to={`/projects/${p._id}`}
                style={{
                  padding: 14,
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="mono" style={{ fontSize: 11, color: 'var(--accent-cyan)' }}>
                    {p.key}
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{p.progress}%</span>
                </div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{p.name}</div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${p.progress}%` }} />
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {p.resolvedIssues} of {p.totalIssues} issues resolved
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <span className="card-title">Recently Updated Issues</span>
            <Link to="/issues" style={{ fontSize: 12, color: 'var(--accent-cyan)' }}>
              View all
            </Link>
          </div>
          {recentIssues.length === 0 ? (
            <EmptyState title="No recent issues" description="Issues you create or update will appear here." />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {recentIssues.map((issue) => (
                <Link
                  key={issue._id}
                  to={`/issues/${issue._id}`}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="mono" style={{ fontSize: 11, color: 'var(--accent-cyan)' }}>
                        {issue.issueKey}
                      </span>
                      <span
                        style={{
                          fontWeight: 500,
                          fontSize: 13,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {issue.title}
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                      {issue.project?.name} • Updated {formatRelativeTime(issue.updatedAt)}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                    <PriorityBadge priority={issue.priority} />
                    <StatusBadge status={issue.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">Recent Project Activity</span>
            <Link to="/activity" style={{ fontSize: 12, color: 'var(--accent-cyan)' }}>
              Full log
            </Link>
          </div>
          {recentActivity.length === 0 ? (
            <EmptyState title="No activity recorded" description="Team actions will appear chronologically." />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {recentActivity.map((act) => (
                <div
                  key={act._id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    paddingBottom: 10,
                    borderBottom: '1px solid var(--border-subtle)',
                  }}
                >
                  <Avatar user={act.actor} size={26} />
                  <div style={{ flex: 1, fontSize: 13 }}>
                    <span style={{ fontWeight: 600 }}>{act.actor?.name}</span>{' '}
                    <span style={{ color: 'var(--text-secondary)' }}>{act.summary}</span>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                      {act.project?.name} • {formatRelativeTime(act.createdAt)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
