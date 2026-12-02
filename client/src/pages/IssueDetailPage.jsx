import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Edit3,
  Trash2,
  Send,
  Paperclip,
  Clock,
  Check,
  X,
} from 'lucide-react';
import { issueService } from '../services/issueService';
import { commentService } from '../services/commentService';
import { projectService } from '../services/projectService';
import { IssueFormModal } from '../components/issues/IssueFormModal';
import { StatusBadge, PriorityBadge, SeverityBadge } from '../components/ui/Badges';
import { Avatar } from '../components/ui/Avatar';
import { PageSkeleton } from '../components/ui/Skeleton';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ISSUE_STATUSES, ISSUE_PRIORITIES, ISSUE_SEVERITIES } from '../utils/constants';
import { formatDate, formatRelativeTime, getErrorMessage } from '../utils/formatters';

const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/api\/?$/, '');

export function IssueDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [issue, setIssue] = useState(null);
  const [role, setRole] = useState('Reporter');
  const [comments, setComments] = useState([]);
  const [activities, setActivities] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);

  const [commentBody, setCommentBody] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingCommentBody, setEditingCommentBody] = useState('');

  const loadIssue = useCallback(async () => {
    setLoading(true);
    try {
      const data = await issueService.getById(id);
      setIssue(data.issue);
      setRole(data.currentUserRole);
      setComments(data.comments || []);
      setActivities(data.activities || []);

      if (data.issue?.project?._id) {
        const proj = await projectService.getById(data.issue.project._id);
        setMembers(proj.project?.members || []);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
      navigate('/issues');
    } finally {
      setLoading(false);
    }
  }, [id, navigate, toast]);

  useEffect(() => {
    loadIssue();
  }, [loadIssue]);

  const handleQuickUpdate = async (patch) => {
    try {
      const data = await issueService.update(issue._id, patch);
      setIssue(data.issue);
      toast.success('Issue updated');
      const refreshed = await issueService.getById(issue._id);
      setActivities(refreshed.activities || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleUploadMore = async (e) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;
    const fd = new FormData();
    selected.forEach((f) => fd.append('attachments', f));
    try {
      const data = await issueService.uploadAttachments(issue._id, fd);
      setIssue((prev) => ({ ...prev, attachments: data.attachments }));
      toast.success('Screenshots uploaded');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDeleteIssue = async () => {
    if (!window.confirm(`Delete ${issue.issueKey}? This cannot be undone.`)) return;
    try {
      await issueService.remove(issue._id);
      toast.success(`Deleted ${issue.issueKey}`);
      navigate('/issues');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    setPostingComment(true);
    try {
      const data = await commentService.add(issue._id, commentBody.trim());
      setComments((prev) => [...prev, data.comment]);
      setCommentBody('');
      toast.success('Comment posted');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setPostingComment(false);
    }
  };

  const handleSaveCommentEdit = async (commentId) => {
    if (!editingCommentBody.trim()) return;
    try {
      const data = await commentService.update(commentId, editingCommentBody.trim());
      setComments((prev) => prev.map((c) => (c._id === commentId ? data.comment : c)));
      setEditingCommentId(null);
      toast.success('Comment updated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await commentService.remove(commentId);
      setComments((prev) => prev.filter((c) => c._id !== commentId));
      toast.success('Comment deleted');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading || !issue) return <PageSkeleton />;

  const canTriage = ['Admin', 'Project Manager', 'Developer'].includes(role);
  const canEditDetails =
    canTriage || (role === 'Reporter' && issue.reporter?._id === user?._id);
  const canDeleteIssue =
    ['Admin', 'Project Manager'].includes(role) ||
    (issue.reporter?._id === user?._id && issue.status === 'Open');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Link to="/issues" className="btn btn-secondary btn-sm">
            <ArrowLeft size={14} /> Issues
          </Link>
          <span className="mono" style={{ fontSize: 13, color: 'var(--accent-cyan)', fontWeight: 600 }}>
            {issue.issueKey}
          </span>
          <Link to={`/projects/${issue.project?._id}`} style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            {issue.project?.name}
          </Link>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          {canEditDetails && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditOpen(true)}>
              <Edit3 size={14} /> Edit Issue
            </button>
          )}
          {canDeleteIssue && (
            <button type="button" className="btn btn-danger btn-sm" onClick={handleDeleteIssue}>
              <Trash2 size={14} /> Delete
            </button>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(260px, 1fr)', gap: 18 }}>
        {/* Left main column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 12 }}>{issue.title}</h1>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
              <StatusBadge status={issue.status} />
              <PriorityBadge priority={issue.priority} />
              <SeverityBadge severity={issue.severity} />
              {(issue.labels || []).map((lbl) => (
                <span
                  key={lbl}
                  className="badge"
                  style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-secondary)' }}
                >
                  #{lbl}
                </span>
              ))}
            </div>

            <div style={{ fontSize: 14, color: 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>
              {issue.description}
            </div>

            {issue.reproductionSteps && (
              <div style={{ marginTop: 18 }}>
                <div className="form-label" style={{ marginBottom: 6 }}>Reproduction Steps</div>
                <div
                  style={{
                    padding: 12,
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: 13,
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {issue.reproductionSteps}
                </div>
              </div>
            )}

            {(issue.expectedResult || issue.actualResult) && (
              <div className="grid-2" style={{ marginTop: 16 }}>
                <div
                  style={{
                    padding: 12,
                    borderRadius: 'var(--radius-sm)',
                    background: 'rgba(16, 185, 129, 0.06)',
                    border: '1px solid rgba(16, 185, 129, 0.2)',
                  }}
                >
                  <div className="form-label" style={{ color: '#34d399', marginBottom: 4 }}>
                    Expected Result
                  </div>
                  <div style={{ fontSize: 13 }}>{issue.expectedResult || '—'}</div>
                </div>
                <div
                  style={{
                    padding: 12,
                    borderRadius: 'var(--radius-sm)',
                    background: 'rgba(239, 68, 68, 0.06)',
                    border: '1px solid rgba(239, 68, 68, 0.2)',
                  }}
                >
                  <div className="form-label" style={{ color: '#f87171', marginBottom: 4 }}>
                    Actual Result
                  </div>
                  <div style={{ fontSize: 13 }}>{issue.actualResult || '—'}</div>
                </div>
              </div>
            )}

            {/* Screenshots */}
            <div style={{ marginTop: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span className="form-label">Attachments ({issue.attachments?.length || 0})</span>
                {canEditDetails && (
                  <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                    <Paperclip size={13} /> Upload Screenshot
                    <input type="file" accept="image/*" multiple hidden onChange={handleUploadMore} />
                  </label>
                )}
              </div>
              {(issue.attachments || []).length > 0 && (
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {issue.attachments.map((att) => (
                    <a
                      key={att._id || att.filename}
                      href={`${API_ORIGIN}${att.url}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        border: '1px solid var(--border-default)',
                        borderRadius: 'var(--radius-sm)',
                        overflow: 'hidden',
                        width: 140,
                        background: 'var(--bg-elevated)',
                      }}
                    >
                      <img
                        src={`${API_ORIGIN}${att.url}`}
                        alt={att.originalName}
                        style={{ width: '100%', height: 90, objectFit: 'cover' }}
                      />
                      <div
                        style={{
                          padding: '4px 6px',
                          fontSize: 11,
                          color: 'var(--text-secondary)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {att.originalName}
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Comments */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Discussion ({comments.length})</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
              {comments.length === 0 ? (
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  No comments yet. Start the discussion below.
                </div>
              ) : (
                comments.map((c) => {
                  const isAuthor = c.author?._id === user?._id;
                  const canDeleteComment = isAuthor || ['Admin', 'Project Manager'].includes(role);
                  return (
                    <div
                      key={c._id}
                      style={{
                        padding: 12,
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg-elevated)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Avatar user={c.author} size={24} />
                          <span style={{ fontWeight: 600, fontSize: 13 }}>{c.author?.name}</span>
                          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            {formatRelativeTime(c.createdAt)} {c.isEdited && '(edited)'}
                          </span>
                        </div>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {isAuthor && (
                            <button
                              type="button"
                              className="icon-btn"
                              style={{ width: 26, height: 26 }}
                              onClick={() => {
                                setEditingCommentId(c._id);
                                setEditingCommentBody(c.body);
                              }}
                              title="Edit comment"
                            >
                              <Edit3 size={12} />
                            </button>
                          )}
                          {canDeleteComment && (
                            <button
                              type="button"
                              className="icon-btn"
                              style={{ width: 26, height: 26 }}
                              onClick={() => handleDeleteComment(c._id)}
                              title="Delete comment"
                            >
                              <Trash2 size={12} color="#f87171" />
                            </button>
                          )}
                        </div>
                      </div>

                      {editingCommentId === c._id ? (
                        <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                          <input
                            className="input"
                            value={editingCommentBody}
                            onChange={(e) => setEditingCommentBody(e.target.value)}
                          />
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleSaveCommentEdit(c._id)}
                          >
                            <Check size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setEditingCommentId(null)}
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <div style={{ fontSize: 13, whiteSpace: 'pre-wrap' }}>{c.body}</div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <form onSubmit={handleAddComment} style={{ display: 'flex', gap: 8 }}>
              <input
                className="input"
                placeholder="Write a comment or status note..."
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
              />
              <button type="submit" className="btn btn-primary" disabled={postingComment}>
                <Send size={14} /> {postingComment ? 'Posting...' : 'Comment'}
              </button>
            </form>
          </div>
        </div>

        {/* Right metadata sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="card-title">Triage & Details</div>

            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="select"
                disabled={!canTriage}
                value={issue.status}
                onChange={(e) => handleQuickUpdate({ status: e.target.value })}
              >
                {ISSUE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Priority</label>
              <select
                className="select"
                disabled={!canTriage}
                value={issue.priority}
                onChange={(e) => handleQuickUpdate({ priority: e.target.value })}
              >
                {ISSUE_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Severity</label>
              <select
                className="select"
                disabled={!canEditDetails}
                value={issue.severity}
                onChange={(e) => handleQuickUpdate({ severity: e.target.value })}
              >
                {ISSUE_SEVERITIES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Assignee</label>
              <select
                className="select"
                disabled={!canTriage}
                value={issue.assignee?._id || ''}
                onChange={(e) => handleQuickUpdate({ assignee: e.target.value || null })}
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.user._id} value={m.user._id}>
                    {m.user.name} ({m.role})
                  </option>
                ))}
              </select>
            </div>

            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Reporter</span>
                <span>{issue.reporter?.name}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Environment</span>
                <span>{issue.environment || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Deadline</span>
                <span>{formatDate(issue.deadline)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Created</span>
                <span>{formatRelativeTime(issue.createdAt)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Updated</span>
                <span>{formatRelativeTime(issue.updatedAt)}</span>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <span className="card-title">Activity History</span>
              <Clock size={14} color="var(--text-muted)" />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {activities.map((act) => (
                <div key={act._id} style={{ fontSize: 12, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 8 }}>
                  <span style={{ fontWeight: 600 }}>{act.actor?.name}</span>{' '}
                  <span style={{ color: 'var(--text-secondary)' }}>{act.summary}</span>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                    {formatRelativeTime(act.createdAt)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <IssueFormModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        issue={issue}
        onSaved={() => {
          setEditOpen(false);
          loadIssue();
        }}
      />
    </div>
  );
}
