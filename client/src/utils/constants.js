export const ISSUE_STATUSES = [
  'Open',
  'In Progress',
  'In Review',
  'Resolved',
  'Closed',
  'Reopened',
];

export const ISSUE_PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];

export const ISSUE_SEVERITIES = ['Blocker', 'Critical', 'Major', 'Minor', 'Trivial'];

export const PROJECT_ROLES = ['Admin', 'Project Manager', 'Developer', 'Reporter'];

export const STATUS_COLORS = {
  Open: { bg: 'rgba(59, 130, 246, 0.14)', text: '#60a5fa', dot: '#3b82f6' },
  'In Progress': { bg: 'rgba(245, 158, 11, 0.14)', text: '#fbbf24', dot: '#f59e0b' },
  'In Review': { bg: 'rgba(168, 85, 247, 0.14)', text: '#c084fc', dot: '#a855f7' },
  Resolved: { bg: 'rgba(16, 185, 129, 0.14)', text: '#34d399', dot: '#10b981' },
  Closed: { bg: 'rgba(100, 116, 139, 0.18)', text: '#94a3b8', dot: '#64748b' },
  Reopened: { bg: 'rgba(239, 68, 68, 0.14)', text: '#f87171', dot: '#ef4444' },
};

export const PRIORITY_COLORS = {
  Critical: { bg: 'rgba(239, 68, 68, 0.16)', text: '#f87171', dot: '#ef4444' },
  High: { bg: 'rgba(249, 115, 22, 0.16)', text: '#fb923c', dot: '#f97316' },
  Medium: { bg: 'rgba(234, 179, 8, 0.14)', text: '#facc15', dot: '#eab308' },
  Low: { bg: 'rgba(6, 182, 212, 0.14)', text: '#22d3ee', dot: '#06b6d4' },
};

export const SEVERITY_COLORS = {
  Blocker: { bg: 'rgba(220, 38, 38, 0.2)', text: '#fca5a5', dot: '#dc2626' },
  Critical: { bg: 'rgba(239, 68, 68, 0.14)', text: '#f87171', dot: '#ef4444' },
  Major: { bg: 'rgba(245, 158, 11, 0.14)', text: '#fbbf24', dot: '#f59e0b' },
  Minor: { bg: 'rgba(59, 130, 246, 0.14)', text: '#60a5fa', dot: '#3b82f6' },
  Trivial: { bg: 'rgba(100, 116, 139, 0.16)', text: '#94a3b8', dot: '#64748b' },
};

export const CHART_PALETTE = [
  '#8b5cf6',
  '#3b82f6',
  '#06b6d4',
  '#10b981',
  '#f59e0b',
  '#ef4444',
];
