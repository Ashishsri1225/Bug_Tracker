import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Edit3, Trash2, Plus, Calendar } from 'lucide-react';
import { projectService } from '../services/projectService';
import { ProjectFormModal } from '../components/projects/ProjectFormModal';
import { TeamManager } from '../components/projects/TeamManager';
import { IssueFormModal } from '../components/issues/IssueFormModal';
import { StatusBadge, PriorityBadge } from '../components/ui/Badges';
import { Avatar } from '../components/ui/Avatar';
import { PageSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { useToast } from '../context/ToastContext';
import { formatDate, formatRelativeTime, getErrorMessage } from '../utils/formatters';

export function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [issueModalOpen, setIssueModalOpen] = useState(false);

  const loadProject = useCallback(async () => {
    setLoading(true);
    try {
      const data = await projectService.getById(id);
      setProject(data.project);
    } catch (err) {
      toast.error(getErrorMessage(err));
      navigate('/projects');
    } finally {
      setLoading(false);
    }
  }, [id, navigate, toast]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  const handleDelete = async () => {
    if (!window.confirm(`Delete project "${project.name}" and all its issues? This cannot be undone.`)) {
      return;
    }
    try {
      await projectService.remove(project._id);
      toast.success('Project deleted');
      navigate('/projects');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading || !project) return <PageSkeleton />;

  const canManage = ['Admin', 'Project Manager'].includes(project.currentUserRole);
  const isAdmin = project.currentUserRole === 'Admin';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link to="/projects" className="btn btn-secondary btn-sm">
            <ArrowLeft size={14} /> Back
          </Link>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="mono" style={{ fontSize: 13, color: 'var(--accent-cyan)', fontWeight: 600 }}>
                {project.key}
              </span>
              <h1 className="page-title">{project.name}</h1>
              <span className="badge" style={{ background: 'rgba(139, 92, 246, 0.14)', color: '#c4b5fd' }}>
                {project.currentUserRole}
              </span>
            </div>
            <p className="page-subtitle">{project.description || 'No description provided.'}</p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setIssueModalOpen(true)}>
            <Plus size={14} /> Report Bug
          </button>
          {canManage && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditOpen(true)}>
              <Edit3 size={14} /> Edit
            </button>
          )}
          {isAdmin && (
            <button type="button" className="btn btn-danger btn-sm" onClick={handleDelete}>
              <Trash2 size={14} /> Delete
            </button>
          )}
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Total Issues</span>
          <span className="kpi-value">{project.stats?.totalIssues || 0}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Resolved</span>
          <span className="kpi-value">{project.stats?.resolvedIssues || 0}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Progress</span>
          <span className="kpi-value">{project.stats?.progress || 0}%</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Timeline</span>
          <div style={{ fontSize: 13, marginTop: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Calendar size={14} color="var(--accent-cyan)" />
            <span>
              {formatDate(project.startDate)} → {formatDate(project.endDate)}
            </span>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <TeamManager
          project={project}
          canManage={canManage}
          onUpdated={(members) => setProject((prev) => ({ ...prev, members }))}
        />

        <div className="card">
          <div className="card-header">
            <span className="card-title">Recent Issues</span>
            <Link to={`/issues?project=${project._id}`} style={{ fontSize: 12, color: 'var(--accent-cyan)' }}>
              View all in tracker
            </Link>
          </div>
          {(project.recentIssues || []).length === 0 ? (
            <EmptyState
              title="No issues in this project"
              description="Report the first bug to begin tracking."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {project.recentIssues.map((issue) => (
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
                    gap: 10,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <span className="mono" style={{ fontSize: 11, color: 'var(--accent-cyan)' }}>
                        {issue.issueKey}
                      </span>
                      <span style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {issue.title}
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>
                      Updated {formatRelativeTime(issue.updatedAt)}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    <PriorityBadge priority={issue.priority} />
                    <StatusBadge status={issue.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Project Activity</span>
        </div>
        {(project.recentActivity || []).length === 0 ? (
          <EmptyState title="No activity yet" />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {project.recentActivity.map((act) => (
              <div
                key={act._id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  paddingBottom: 8,
                  borderBottom: '1px solid var(--border-subtle)',
                  fontSize: 13,
                }}
              >
                <Avatar user={act.actor} size={24} />
                <span style={{ fontWeight: 600 }}>{act.actor?.name}</span>
                <span style={{ color: 'var(--text-secondary)', flex: 1 }}>{act.summary}</span>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {formatRelativeTime(act.createdAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <ProjectFormModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        project={project}
        onSaved={() => {
          setEditOpen(false);
          loadProject();
        }}
      />

      <IssueFormModal
        isOpen={issueModalOpen}
        onClose={() => setIssueModalOpen(false)}
        defaultProjectId={project._id}
        onSaved={() => {
          setIssueModalOpen(false);
          loadProject();
        }}
      />
    </div>
  );
}
