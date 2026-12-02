import { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { projectService } from '../../services/projectService';
import { issueService } from '../../services/issueService';
import { ISSUE_PRIORITIES, ISSUE_SEVERITIES } from '../../utils/constants';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/formatters';

export function IssueFormModal({
  isOpen,
  onClose,
  defaultProjectId = '',
  issue = null,
  onSaved,
}) {
  const toast = useToast();
  const isEdit = Boolean(issue);
  const [projects, setProjects] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [files, setFiles] = useState([]);

  const [form, setForm] = useState({
    project: defaultProjectId || '',
    title: '',
    description: '',
    priority: 'Medium',
    severity: 'Major',
    assignee: '',
    reproductionSteps: '',
    expectedResult: '',
    actualResult: '',
    environment: '',
    labels: '',
    deadline: '',
  });

  useEffect(() => {
    if (!isOpen) return;
    projectService
      .list({ status: 'Active' })
      .then((data) => {
        const list = data.projects || [];
        setProjects(list);
        if (!isEdit && !form.project && list.length > 0) {
          setForm((prev) => ({ ...prev, project: defaultProjectId || list[0]._id }));
        }
      })
      .catch(() => {});
  }, [isOpen, defaultProjectId, isEdit]);

  useEffect(() => {
    if (issue) {
      setForm({
        project: issue.project?._id || issue.project || '',
        title: issue.title || '',
        description: issue.description || '',
        priority: issue.priority || 'Medium',
        severity: issue.severity || 'Major',
        assignee: issue.assignee?._id || issue.assignee || '',
        reproductionSteps: issue.reproductionSteps || '',
        expectedResult: issue.expectedResult || '',
        actualResult: issue.actualResult || '',
        environment: issue.environment || '',
        labels: (issue.labels || []).join(', '),
        deadline: issue.deadline ? issue.deadline.slice(0, 10) : '',
      });
    } else {
      setForm((prev) => ({
        ...prev,
        project: defaultProjectId || prev.project || '',
        title: '',
        description: '',
        priority: 'Medium',
        severity: 'Major',
        assignee: '',
        reproductionSteps: '',
        expectedResult: '',
        actualResult: '',
        environment: '',
        labels: '',
        deadline: '',
      }));
      setFiles([]);
    }
  }, [issue, defaultProjectId, isOpen]);

  const selectedProject = projects.find((p) => p._id === form.project);
  const members = selectedProject?.members || [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.project) {
      toast.error('Please create or select a project first');
      return;
    }
    setSubmitting(true);
    try {
      if (isEdit) {
        const data = await issueService.update(issue._id, {
          title: form.title,
          description: form.description,
          priority: form.priority,
          severity: form.severity,
          assignee: form.assignee || null,
          reproductionSteps: form.reproductionSteps,
          expectedResult: form.expectedResult,
          actualResult: form.actualResult,
          environment: form.environment,
          labels: form.labels,
          deadline: form.deadline || null,
        });
        toast.success(`Updated ${data.issue.issueKey}`);
        onSaved(data.issue);
      } else {
        const fd = new FormData();
        fd.append('project', form.project);
        fd.append('title', form.title);
        fd.append('description', form.description);
        fd.append('priority', form.priority);
        fd.append('severity', form.severity);
        if (form.assignee) fd.append('assignee', form.assignee);
        fd.append('reproductionSteps', form.reproductionSteps);
        fd.append('expectedResult', form.expectedResult);
        fd.append('actualResult', form.actualResult);
        fd.append('environment', form.environment);
        fd.append('labels', form.labels);
        if (form.deadline) fd.append('deadline', form.deadline);
        files.forEach((f) => fd.append('attachments', f));

        const data = await issueService.create(fd);
        toast.success(`Created ${data.issue.issueKey}`);
        onSaved(data.issue);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? `Edit ${issue.issueKey}` : 'Report New Issue'}
      maxWidth={720}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="issue-form" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Issue'}
          </button>
        </>
      }
    >
      <form id="issue-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Project *</label>
            <select
              className="select"
              required
              disabled={isEdit}
              value={form.project}
              onChange={(e) => setForm({ ...form, project: e.target.value, assignee: '' })}
            >
              <option value="">Select project...</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  [{p.key}] {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Assignee</label>
            <select
              className="select"
              value={form.assignee}
              onChange={(e) => setForm({ ...form, assignee: e.target.value })}
            >
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.user._id} value={m.user._id}>
                  {m.user.name} ({m.role})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Issue Title *</label>
          <input
            className="input"
            required
            placeholder="Concise summary of the bug..."
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Description *</label>
          <textarea
            className="textarea"
            required
            placeholder="Detailed description of the issue..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>

        <div className="grid-3">
          <div className="form-group">
            <label className="form-label">Priority</label>
            <select
              className="select"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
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
              value={form.severity}
              onChange={(e) => setForm({ ...form, severity: e.target.value })}
            >
              {ISSUE_SEVERITIES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Deadline</label>
            <input
              type="date"
              className="input"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Reproduction Steps</label>
          <textarea
            className="textarea"
            style={{ minHeight: 70 }}
            placeholder="1. Navigate to...\n2. Click on..."
            value={form.reproductionSteps}
            onChange={(e) => setForm({ ...form, reproductionSteps: e.target.value })}
          />
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Expected Result</label>
            <input
              className="input"
              placeholder="What should happen"
              value={form.expectedResult}
              onChange={(e) => setForm({ ...form, expectedResult: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Actual Result</label>
            <input
              className="input"
              placeholder="What actually happened"
              value={form.actualResult}
              onChange={(e) => setForm({ ...form, actualResult: e.target.value })}
            />
          </div>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Environment</label>
            <input
              className="input"
              placeholder="e.g. Chrome 131 / Windows 11 / v2.4.0"
              value={form.environment}
              onChange={(e) => setForm({ ...form, environment: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Labels (comma-separated)</label>
            <input
              className="input"
              placeholder="e.g. auth, api, regression"
              value={form.labels}
              onChange={(e) => setForm({ ...form, labels: e.target.value })}
            />
          </div>
        </div>

        {!isEdit && (
          <div className="form-group">
            <label className="form-label">Attach Screenshots (PNG, JPG, WEBP, GIF — max 5)</label>
            <input
              type="file"
              accept="image/*"
              multiple
              className="input"
              onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 5))}
            />
          </div>
        )}
      </form>
    </Modal>
  );
}
