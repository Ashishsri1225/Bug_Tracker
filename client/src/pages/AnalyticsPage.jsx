import { useEffect, useState, useCallback } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { analyticsService } from '../services/analyticsService';
import { projectService } from '../services/projectService';
import { PageSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { CHART_PALETTE } from '../utils/constants';

const TOOLTIP_STYLE = {
  background: '#161a26',
  border: '1px solid #2e3448',
  borderRadius: 8,
  color: '#f1f5f9',
};

export function AnalyticsPage() {
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState('');
  const [days, setDays] = useState(30);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    projectService.list().then((d) => setProjects(d.projects || [])).catch(() => {});
  }, []);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const params = { days };
      if (projectId) params.projectId = projectId;
      const data = await analyticsService.get(params);
      setAnalytics(data.analytics);
    } finally {
      setLoading(false);
    }
  }, [projectId, days]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading || !analytics) return <PageSkeleton />;

  // Merge createdOverTime and resolvedOverTime by date
  const trendMap = new Map();
  (analytics.createdOverTime || []).forEach((item) => {
    trendMap.set(item.date, { date: item.date, created: item.count, resolved: 0 });
  });
  (analytics.resolvedOverTime || []).forEach((item) => {
    const existing = trendMap.get(item.date) || { date: item.date, created: 0, resolved: 0 };
    existing.resolved = item.count;
    trendMap.set(item.date, existing);
  });
  const trendData = Array.from(trendMap.values()).sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Analytics & Velocity</h1>
          <p className="page-subtitle">Real-time metrics aggregated directly from MongoDB.</p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <select
            className="select"
            style={{ width: 200 }}
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
          >
            <option value="">All Projects</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                [{p.key}] {p.name}
              </option>
            ))}
          </select>

          <select
            className="select"
            style={{ width: 140 }}
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
          >
            <option value={14}>Last 14 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
        </div>
      </div>

      <div className="grid-3">
        <div className="card">
          <div className="card-header">
            <span className="card-title">Issues by Status</span>
          </div>
          {analytics.byStatus.length === 0 ? (
            <EmptyState title="No data" />
          ) : (
            <div style={{ width: '100%', height: 220 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={analytics.byStatus} dataKey="value" nameKey="name" innerRadius={45} outerRadius={78}>
                    {analytics.byStatus.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_PALETTE[idx % CHART_PALETTE.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">Issues by Priority</span>
          </div>
          {analytics.byPriority.length === 0 ? (
            <EmptyState title="No data" />
          ) : (
            <div style={{ width: '100%', height: 220 }}>
              <ResponsiveContainer>
                <BarChart data={analytics.byPriority}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#222635" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="value" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">Issues by Severity</span>
          </div>
          {analytics.bySeverity.length === 0 ? (
            <EmptyState title="No data" />
          ) : (
            <div style={{ width: '100%', height: 220 }}>
              <ResponsiveContainer>
                <BarChart data={analytics.bySeverity}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#222635" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="value" fill="#06b6d4" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Issues Created vs Resolved Over Time</span>
        </div>
        {trendData.length === 0 ? (
          <EmptyState title="No trend data in selected window" />
        ) : (
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222635" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend />
                <Line type="monotone" dataKey="created" stroke="#8b5cf6" strokeWidth={2} name="Created" />
                <Line type="monotone" dataKey="resolved" stroke="#10b981" strokeWidth={2} name="Resolved" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <span className="card-title">Developer Workload</span>
          </div>
          {analytics.developerWorkload.length === 0 ? (
            <EmptyState title="No assigned issues yet" />
          ) : (
            <div style={{ width: '100%', height: 250 }}>
              <ResponsiveContainer>
                <BarChart data={analytics.developerWorkload} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#222635" />
                  <XAxis type="number" stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" stroke="#94a3b8" fontSize={12} width={110} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend />
                  <Bar dataKey="active" stackId="a" fill="#3b82f6" name="Active" />
                  <Bar dataKey="resolved" stackId="a" fill="#10b981" name="Resolved" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">Project Resolution Progress (%)</span>
          </div>
          {analytics.projectResolutionProgress.length === 0 ? (
            <EmptyState title="No project data yet" />
          ) : (
            <div style={{ width: '100%', height: 250 }}>
              <ResponsiveContainer>
                <BarChart data={analytics.projectResolutionProgress}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#222635" />
                  <XAxis dataKey="key" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} domain={[0, 100]} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="progress" fill="#06b6d4" radius={[6, 6, 0, 0]} name="Resolved %" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
