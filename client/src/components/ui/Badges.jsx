import { STATUS_COLORS, PRIORITY_COLORS, SEVERITY_COLORS } from '../../utils/constants';

function StyledBadge({ label, palette }) {
  const style = palette[label] || {
    bg: 'rgba(148, 163, 184, 0.14)',
    text: '#94a3b8',
    dot: '#94a3b8',
  };
  return (
    <span
      className="badge"
      style={{
        backgroundColor: style.bg,
        color: style.text,
        borderColor: `${style.dot}33`,
      }}
    >
      <span className="badge-dot" style={{ backgroundColor: style.dot }} />
      {label}
    </span>
  );
}

export function StatusBadge({ status }) {
  return <StyledBadge label={status} palette={STATUS_COLORS} />;
}

export function PriorityBadge({ priority }) {
  return <StyledBadge label={priority} palette={PRIORITY_COLORS} />;
}

export function SeverityBadge({ severity }) {
  return <StyledBadge label={severity} palette={SEVERITY_COLORS} />;
}
