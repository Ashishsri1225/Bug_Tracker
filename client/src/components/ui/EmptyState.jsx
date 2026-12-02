export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div
      style={{
        padding: '44px 20px',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 10,
      }}
    >
      {Icon && (
        <div
          style={{
            width: 46,
            height: 46,
            borderRadius: 12,
            background: 'rgba(124, 58, 237, 0.12)',
            border: '1px solid rgba(139, 92, 246, 0.25)',
            display: 'grid',
            placeItems: 'center',
            color: '#c4b5fd',
          }}
        >
          <Icon size={22} />
        </div>
      )}
      <div style={{ fontWeight: 600, fontSize: 15 }}>{title}</div>
      {description && (
        <div style={{ color: 'var(--text-secondary)', fontSize: 13, maxWidth: 380 }}>
          {description}
        </div>
      )}
      {action && <div style={{ marginTop: 6 }}>{action}</div>}
    </div>
  );
}
