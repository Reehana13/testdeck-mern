export const TEST_STATUSES = ['Not Run', 'Pass', 'Fail', 'Blocked'];
export const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
export const BUG_TYPES = ['Defect', 'Usability', 'Feature Request'];
export const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];
export const BUG_PRIORITIES = ['P1', 'P2', 'P3', 'P4'];
export const BUG_STATUSES = ['Open', 'In Progress', 'Fixed', 'Verified', 'Closed', "Won't Fix"];

export const formatDate = (value) =>
  value ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';
