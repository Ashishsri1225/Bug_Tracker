import { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { projectService } from '../../services/projectService';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/formatters';

export function ProjectFormModal({ isOpen, onClose, project = null, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(project);

  const [form, setForm] = useState({
    name: '',
    key: '',
    description: '',
    startDate: '',
    endDate: '',
    status: 'Active',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (project) {
      setForm({
        name: project.name || '',
        key: project.key || '',
        description: project.description || '',
        startDate: project.startDate ? project.startDate.slice(0, 10) : '',
        endDate: project.endDate ? project.endDate.slice(0, 10) : '',
        status: project.status || 'Active',
      });
    } else {
      setForm({
        name: '',
        key: '',
        description: '',
        startDate: '',
        endDate: '',
        status: 'Active',
      });
    }
  }, [project, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        name: form.name,
        description: form.description,
        startDate: form.startDate || null,
        endDate: form.endDate || null,
      };
      if (!isEdit) {
        payload.key = form.key.toUpperCase();
      } else {
        payload.status = form.status;
      }

      const data = isEdit
        ? await projectService.update(project._id, payload)
        : await projectService.create(payload);

      toast.success(isEdit ? 'Project updated' : 'Project created');
      onSaved(data.project);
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
      title={isEdit ? `Edit ${project.name}` : 'Create New Project'}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="project-form" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Project'}
          </button>
        </>
      }
    >
      <form id="project-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Project Name *</label>
            <input
              className="input"
              required
              placeholder="e.g. BugTrace Core"
              value={form.name}
              onChange={(e) => {
                const name = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  name,
                  key:
                    !isEdit && !prev.key
                      ? name
                          .replace(/[^a-zA-Z0-9]/g, '')
                          .slice(0, 4)
                          .toUpperCase()
                      : prev.key,
                }));
              }}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Project Key *</label>
            <input
              className="input mono"
              required
              disabled={isEdit}
              placeholder="e.g. BT"
              maxLength={10}
              value={form.key}
              onChange={(e) => setForm({ ...form, key: e.target.value.toUpperCase() })}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Description</label>
          <textarea
            className="textarea"
            placeholder="Describe the scope, architecture, and goals of this project..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Start Date</label>
            <input
              type="date"
              className="input"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Target End Date</label>
            <input
              type="date"
              className="input"
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
            />
          </div>
        </div>

        {isEdit && (
          <div className="form-group">
            <label className="form-label">Project Status</label>
            <select
              className="select"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="Active">Active</option>
              <option value="Archived">Archived</option>
            </select>
          </div>
        )}
      </form>
    </Modal>
  );
}
