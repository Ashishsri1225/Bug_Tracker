import { getInitials } from '../../utils/formatters';

export function Avatar({ user, size = 28 }) {
  const name = user?.name || 'Unassigned';
  const color = user?.avatarColor || '#3b82f6';
  return (
    <span
      title={name}
      style={{
        width: size,
        height: size,
        borderRadius: '999px',
        background: color,
        color: '#fff',
        fontSize: Math.max(10, Math.round(size * 0.38)),
        fontWeight: 600,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        border: '1px solid rgba(255,255,255,0.16)',
      }}
    >
      {getInitials(name)}
    </span>
  );
}
