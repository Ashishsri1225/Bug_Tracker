import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { History } from 'lucide-react';
import { activityService } from '../services/analyticsService';
import { projectService } from '../services/projectService';
import { Avatar } from '../components/ui/Avatar';
import { Pagination } from '../components/ui/Pagination';
import { PageSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { formatRelativeTime } from '../utils/formatters';

export function ActivityPage() {
  const [activities, setActivities] = useState([]);
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    projectService.list().then((d) => setProjects(d.projects || [])).catch(() => {});
  }, []);

  const loadActivities = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 25 };
      if (projectId) params.projectId = projectId;
      const data = await activityService.list(params);
      setActivities(data.activities || []);
      setPagination(data.pagination || null);
    } finally {
      setLoading(false);
    }
  }, [projectId, page]);

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Activity Log</h1>
          <p className="page-subtitle">Chronological audit trail of project and issue events.</p>
        </div>

        <select
          className="select"
          style={{ width: 220 }}
          value={projectId}
          onChange={(e) => {
            setProjectId(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Projects</option>
          {projects.map((p) => (
            <option key={p._id} value={p._id}>
              [{p.key}] {p.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <PageSkeleton />
      ) : activities.length === 0 ? (
        <div className="card">
          <EmptyState icon={History} title="No activity yet" description="Actions taken across your projects will show up here." />
        </div>
      ) : (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {activities.map((act) => (
            <div
              key={act._id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                paddingBottom: 12,
                borderBottom: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Avatar user={act.actor} size={30} />
                <div>
                  <div style={{ fontSize: 13 }}>
                    <span style={{ fontWeight: 600 }}>{act.actor?.name}</span>{' '}
                    <span style={{ color: 'var(--text-secondary)' }}>{act.summary}</span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                    <Link to={`/projects/${act.project?._id}`} style={{ color: 'var(--accent-cyan)' }}>
                      {act.project?.name}
                    </Link>
                    {act.issue && (
                      <>
                        {' '}
                        •{' '}
                        <Link to={`/issues/${act.issue._id}`} className="mono">
                          {act.issue.issueKey}
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <span style={{ fontSize: 12, color: 'var(--text-muted)', flexShrink: 0 }}>
                {formatRelativeTime(act.createdAt)}
              </span>
            </div>
          ))}
          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
}
