import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search, Bug, RotateCcw } from 'lucide-react';
import { issueService } from '../services/issueService';
import { projectService } from '../services/projectService';
import { IssueFormModal } from '../components/issues/IssueFormModal';
import { StatusBadge, PriorityBadge, SeverityBadge } from '../components/ui/Badges';
import { Avatar } from '../components/ui/Avatar';
import { Pagination } from '../components/ui/Pagination';
import { PageSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { ISSUE_STATUSES, ISSUE_PRIORITIES, ISSUE_SEVERITIES } from '../utils/constants';
import { useDebounce } from '../hooks/useDebounce';
import { formatRelativeTime } from '../utils/formatters';

export function IssuesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [issues, setIssues] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    project: searchParams.get('project') || '',
    status: searchParams.get('status') || '',
    priority: searchParams.get('priority') || '',
    severity: searchParams.get('severity') || '',
    assignee: searchParams.get('assignee') || '',
    reporter: searchParams.get('reporter') || '',
    dateFrom: searchParams.get('dateFrom') || '',
    dateTo: searchParams.get('dateTo') || '',
    sortBy: searchParams.get('sortBy') || 'updatedAt',
    sortOrder: searchParams.get('sortOrder') || 'desc',
    page: Number(searchParams.get('page')) || 1,
  });

  const debouncedSearch = useDebounce(filters.search, 300);

  useEffect(() => {
    projectService.list().then((d) => setProjects(d.projects || [])).catch(() => {});
  }, []);

  useEffect(() => {
    const urlSearch = searchParams.get('search') || '';
    if (urlSearch !== filters.search) {
      setFilters((prev) => ({ ...prev, search: urlSearch, page: 1 }));
    }
  }, [searchParams]);

  const fetchIssues = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page: filters.page,
        limit: 15,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (filters.project) params.project = filters.project;
      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;
      if (filters.severity) params.severity = filters.severity;
      if (filters.assignee) params.assignee = filters.assignee;
      if (filters.reporter) params.reporter = filters.reporter;
      if (filters.dateFrom) params.dateFrom = filters.dateFrom;
      if (filters.dateTo) params.dateTo = filters.dateTo;

      const data = await issueService.list(params);
      setIssues(data.issues || []);
      setPagination(data.pagination || null);
    } finally {
      setLoading(false);
    }
  }, [
    debouncedSearch,
    filters.project,
    filters.status,
    filters.priority,
    filters.severity,
    filters.assignee,
    filters.reporter,
    filters.dateFrom,
    filters.dateTo,
    filters.sortBy,
    filters.sortOrder,
    filters.page,
  ]);

  useEffect(() => {
    fetchIssues();
  }, [fetchIssues]);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const resetFilters = () => {
    setSearchParams({});
    setFilters({
      search: '',
      project: '',
      status: '',
      priority: '',
      severity: '',
      assignee: '',
      reporter: '',
      dateFrom: '',
      dateTo: '',
      sortBy: 'updatedAt',
      sortOrder: 'desc',
      page: 1,
    });
  };

  const selectedProject = projects.find((p) => p._id === filters.project);
  const memberList = selectedProject
    ? selectedProject.members || []
    : Array.from(
        new Map(
          projects.flatMap((p) => p.members || []).map((m) => [m.user._id, m])
        ).values()
      );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Issue Tracker</h1>
          <p className="page-subtitle">Search, triage, and resolve bugs across your projects.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
          <Plus size={16} />
          <span>Report Bug</span>
        </button>
      </div>

      <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 2, minWidth: 220 }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: 11,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              className="input"
              style={{ paddingLeft: 34 }}
              placeholder="Search by key (BT-12), title, description, or label..."
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
            />
          </div>

          <select
            className="select"
            style={{ flex: 1, minWidth: 150 }}
            value={filters.project}
            onChange={(e) => updateFilter('project', e.target.value)}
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
            style={{ flex: 1, minWidth: 135 }}
            value={filters.status}
            onChange={(e) => updateFilter('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {ISSUE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            className="select"
            style={{ flex: 1, minWidth: 135 }}
            value={filters.priority}
            onChange={(e) => updateFilter('priority', e.target.value)}
          >
            <option value="">All Priorities</option>
            {ISSUE_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            className="select"
            style={{ flex: 1, minWidth: 135 }}
            value={filters.severity}
            onChange={(e) => updateFilter('severity', e.target.value)}
          >
            <option value="">All Severities</option>
            {ISSUE_SEVERITIES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            className="select"
            style={{ width: 170 }}
            value={filters.assignee}
            onChange={(e) => updateFilter('assignee', e.target.value)}
          >
            <option value="">Any Assignee</option>
            <option value="unassigned">Unassigned</option>
            {memberList.map((m) => (
              <option key={m.user._id} value={m.user._id}>
                {m.user.name}
              </option>
            ))}
          </select>

          <select
            className="select"
            style={{ width: 170 }}
            value={filters.reporter}
            onChange={(e) => updateFilter('reporter', e.target.value)}
          >
            <option value="">Any Reporter</option>
            {memberList.map((m) => (
              <option key={m.user._id} value={m.user._id}>
                {m.user.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            className="input"
            style={{ width: 150 }}
            title="Created From"
            value={filters.dateFrom}
            onChange={(e) => updateFilter('dateFrom', e.target.value)}
          />
          <input
            type="date"
            className="input"
            style={{ width: 150 }}
            title="Created To"
            value={filters.dateTo}
            onChange={(e) => updateFilter('dateTo', e.target.value)}
          />

          <select
            className="select"
            style={{ width: 165 }}
            value={`${filters.sortBy}:${filters.sortOrder}`}
            onChange={(e) => {
              const [sortBy, sortOrder] = e.target.value.split(':');
              setFilters((prev) => ({ ...prev, sortBy, sortOrder, page: 1 }));
            }}
          >
            <option value="updatedAt:desc">Recently Updated</option>
            <option value="createdAt:desc">Newest First</option>
            <option value="createdAt:asc">Oldest First</option>
            <option value="deadline:asc">Earliest Deadline</option>
            <option value="issueKey:asc">Issue Key (A-Z)</option>
          </select>

          <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>
      </div>

      {loading ? (
        <PageSkeleton />
      ) : issues.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Bug}
            title="No matching issues"
            description="Try adjusting your filters or report a new bug."
            action={
              <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
                <Plus size={15} /> Report Bug
              </button>
            }
          />
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Key</th>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Severity</th>
                  <th>Assignee</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {issues.map((issue) => (
                  <tr key={issue._id}>
                    <td>
                      <Link
                        to={`/issues/${issue._id}`}
                        className="mono"
                        style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}
                      >
                        {issue.issueKey}
                      </Link>
                    </td>
                    <td>
                      <Link to={`/issues/${issue._id}`} style={{ fontWeight: 500 }}>
                        {issue.title}
                      </Link>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                        {issue.project?.name}
                        {issue.labels?.length > 0 && ` • ${issue.labels.join(', ')}`}
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={issue.status} />
                    </td>
                    <td>
                      <PriorityBadge priority={issue.priority} />
                    </td>
                    <td>
                      <SeverityBadge severity={issue.severity} />
                    </td>
                    <td>
                      {issue.assignee ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                          <Avatar user={issue.assignee} size={22} />
                          <span style={{ fontSize: 12 }}>{issue.assignee.name}</span>
                        </div>
                      ) : (
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Unassigned</span>
                      )}
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {formatRelativeTime(issue.updatedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ padding: '0 16px 14px' }}>
            <Pagination
              pagination={pagination}
              onPageChange={(nextPage) => setFilters((prev) => ({ ...prev, page: nextPage }))}
            />
          </div>
        </div>
      )}

      <IssueFormModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        defaultProjectId={filters.project}
        onSaved={() => {
          setCreateOpen(false);
          fetchIssues();
        }}
      />
    </div>
  );
}
