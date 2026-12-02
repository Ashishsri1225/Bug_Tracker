import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authService } from '../services/authService';
import { Avatar } from '../components/ui/Avatar';
import { getErrorMessage } from '../utils/formatters';

const SWATCHES = ['#7c3aed', '#2563eb', '#06b6d4', '#10b981', '#f59e0b', '#ec4899'];

export function ProfilePage() {
  const { user, updateUser } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({
    name: user?.name || '',
    jobTitle: user?.jobTitle || '',
    bio: user?.bio || '',
    avatarColor: user?.avatarColor || '#7c3aed',
    currentPassword: '',
    newPassword: '',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        jobTitle: form.jobTitle,
        bio: form.bio,
        avatarColor: form.avatarColor,
      };
      if (form.newPassword) {
        payload.currentPassword = form.currentPassword;
        payload.newPassword = form.newPassword;
      }
      const data = await authService.updateProfile(payload);
      updateUser(data.user);
      setForm((prev) => ({ ...prev, currentPassword: '', newPassword: '' }));
      toast.success('Profile updated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: 680, display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <h1 className="page-title">Profile & Security</h1>
        <p className="page-subtitle">Manage your developer identity and password.</p>
      </div>

      <form onSubmit={handleSubmit} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Avatar user={{ ...user, avatarColor: form.avatarColor, name: form.name }} size={52} />
          <div>
            <div style={{ fontWeight: 600, fontSize: 16 }}>{form.name}</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{user?.email}</div>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Avatar Accent</label>
          <div style={{ display: 'flex', gap: 8 }}>
            {SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setForm({ ...form, avatarColor: hex })}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 999,
                  background: hex,
                  border: form.avatarColor === hex ? '2px solid #fff' : '2px solid transparent',
                }}
              />
            ))}
          </div>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input
              className="input"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Job Title</label>
            <input
              className="input"
              value={form.jobTitle}
              onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Bio</label>
          <textarea
            className="textarea"
            style={{ minHeight: 72 }}
            placeholder="Tell your team what you work on..."
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
          />
        </div>

        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 14 }}>
          <div className="form-label" style={{ marginBottom: 10 }}>Change Password (optional)</div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Current Password</label>
              <input
                type="password"
                className="input"
                value={form.currentPassword}
                onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">New Password</label>
              <input
                type="password"
                className="input"
                minLength={6}
                value={form.newPassword}
                onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
              />
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
