import { useState } from 'react';
import { UserPlus, Trash2 } from 'lucide-react';
import { projectService } from '../../services/projectService';
import { PROJECT_ROLES } from '../../utils/constants';
import { Avatar } from '../ui/Avatar';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/formatters';

export function TeamManager({ project, canManage, onUpdated }) {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Developer');
  const [adding, setAdding] = useState(false);

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setAdding(true);
    try {
      const data = await projectService.addMember(project._id, {
        email: email.trim(),
        role,
      });
      toast.success('Team member added');
      setEmail('');
      onUpdated(data.members);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAdding(false);
    }
  };

  const handleRoleChange = async (memberId, nextRole) => {
    try {
      const data = await projectService.updateMemberRole(project._id, memberId, nextRole);
      toast.success('Role updated');
      onUpdated(data.members);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleRemove = async (memberId, name) => {
    try {
      const data = await projectService.removeMember(project._id, memberId);
      toast.success(`Removed ${name}`);
      onUpdated(data.members);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">Team Members ({project.members?.length || 0})</span>
      </div>

      {canManage && (
        <form
          onSubmit={handleAddMember}
          style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}
        >
          <input
            type="email"
            className="input"
            style={{ flex: 2, minWidth: 200 }}
            placeholder="Add member by registered email..."
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <select
            className="select"
            style={{ flex: 1, minWidth: 140 }}
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            {PROJECT_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn-primary" disabled={adding}>
            <UserPlus size={15} />
            <span>{adding ? 'Adding...' : 'Add Member'}</span>
          </button>
        </form>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {(project.members || []).map((m) => {
          const memberUser = m.user;
          const isOwner = project.owner?._id === memberUser?._id;
          return (
            <div
              key={memberUser?._id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <Avatar user={memberUser} size={32} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>
                    {memberUser?.name}{' '}
                    {isOwner && (
                      <span
                        className="badge"
                        style={{
                          marginLeft: 6,
                          background: 'rgba(139, 92, 246, 0.16)',
                          color: '#c4b5fd',
                        }}
                      >
                        Owner
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {memberUser?.email}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {canManage && !isOwner ? (
                  <>
                    <select
                      className="select"
                      style={{ width: 150, padding: '5px 8px', fontSize: 12 }}
                      value={m.role}
                      onChange={(e) => handleRoleChange(memberUser._id, e.target.value)}
                    >
                      {PROJECT_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="icon-btn"
                      title="Remove member"
                      onClick={() => handleRemove(memberUser._id, memberUser.name)}
                    >
                      <Trash2 size={14} color="#f87171" />
                    </button>
                  </>
                ) : (
                  <span className="badge" style={{ background: 'rgba(255,255,255,0.06)' }}>
                    {m.role}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
