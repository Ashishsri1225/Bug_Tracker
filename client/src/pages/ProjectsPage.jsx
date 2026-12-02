import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, FolderKanban, Users, Calendar, Search } from 'lucide-react';
import { projectService } from '../services/projectService';
import { ProjectFormModal } from '../components/projects/ProjectFormModal';
import { PageSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { useDebounce } from '../hooks/useDebounce';
import { formatDate } from '../utils/formatters';

export function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('Active');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const debouncedSearch = useDebounce(search, 250);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter !== 'All') params.status = statusFilter;
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      const data = await projectService.list(params);
      setProjects(data.projects || []);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, debouncedSearch]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">Organize repositories, teams, and bug backlogs.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
          <Plus size={16} />
          <span>New Project</span>
        </button>
      </div>

      <div className="card" style={{ padding: 14, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
          <Search
            size={15}
            style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
          />
          <input
            className="input"
            style={{ paddingLeft: 34 }}
            placeholder="Filter projects by name or key..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {['Active', 'Archived', 'All'].map((st) => (
            <button
              key={st}
              type="button"
              className={`btn btn-sm ${statusFilter === st ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setStatusFilter(st)}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <PageSkeleton />
      ) : projects.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={FolderKanban}
            title="No projects found"
            description="Create a new project to start tracking bugs and assigning developers."
            action={
              <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
                <Plus size={15} /> Create Project
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid-3">
          {projects.map((p) => (
            <Link
              key={p._id}
              to={`/projects/${p._id}`}
              className="card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                transition: 'border-color 0.15s ease, transform 0.15s ease',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  className="mono"
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    padding: '3px 8px',
                    borderRadius: 6,
                    background: 'rgba(6, 182, 212, 0.12)',
                    color: 'var(--accent-cyan)',
                  }}
                >
                  {p.key}
                </span>
                <span
                  className="badge"
                  style={{
                    background:
                      p.status === 'Active'
                        ? 'rgba(16, 185, 129, 0.14)'
                        : 'rgba(100, 116, 139, 0.18)',
                    color: p.status === 'Active' ? '#34d399' : '#94a3b8',
                  }}
                >
                  {p.status}
                </span>
              </div>

              <div>
                <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 4 }}>{p.name}</div>
                <div
                  style={{
                    fontSize: 13,
                    color: 'var(--text-secondary)',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    minHeight: 38,
                  }}
                >
                  {p.description || 'No description provided.'}
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Resolution</span>
                  <span style={{ fontWeight: 600 }}>{p.stats?.progress || 0}%</span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${p.stats?.progress || 0}%` }} />
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingTop: 10,
                  borderTop: '1px solid var(--border-subtle)',
                  fontSize: 12,
                  color: 'var(--text-muted)',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Users size={13} /> {p.members?.length || 0} members
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Calendar size={13} /> {p.endDate ? formatDate(p.endDate) : `${p.stats?.totalIssues || 0} issues`}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <ProjectFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          setModalOpen(false);
          fetchProjects();
        }}
      />
    </div>
  );
}
