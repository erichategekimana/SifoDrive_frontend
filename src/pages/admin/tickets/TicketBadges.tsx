import type { HelpTicketDTO } from '../../../core/services/SupportTicketService';

export const getRoleBadge = (role?: string) => {
  const r = role ? role.toUpperCase() : 'STUDENT';
  let label = 'Student';

  switch (r) {
    case 'TUTOR':
      label = 'Tutor';
      break;
    case 'TRAINING_ADMIN':
      label = 'Training Admin';
      break;
    case 'BOARD_REVIEWER':
      label = 'Board Reviewer';
      break;
    case 'AGENT':
      label = 'Agent';
      break;
    case 'ENTERPRISE_ADMIN':
      label = 'Enterprise Admin';
      break;
    case 'SYSTEM_ADMIN':
      label = 'System Admin';
      break;
    case 'GUEST':
      label = 'Guest';
      break;
    default:
      label = 'Student';
  }

  return (
    <span
      style={{
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
        fontSize: '0.72rem',
        fontWeight: 600,
        color: 'var(--text-secondary)',
        letterSpacing: '0.02em',
      }}
    >
      {label}
    </span>
  );
};

export const getStatusBadge = (status: HelpTicketDTO['status']) => {
  switch (status) {
    case 'OPEN':
      return <span className="canvas-badge canvas-badge-open">Open</span>;
    case 'IN_PROGRESS':
      return <span className="canvas-badge canvas-badge-progress">In Progress</span>;
    case 'RESOLVED':
      return <span className="canvas-badge canvas-badge-resolved">Resolved</span>;
    case 'CLOSED':
      return <span className="canvas-badge canvas-badge-closed">Closed</span>;
    case 'REOPENED':
      return <span className="canvas-badge canvas-badge-reopened">Reopened</span>;
    default:
      return <span className="canvas-badge">{status}</span>;
  }
};

export const getPriorityBadge = (prio: HelpTicketDTO['priority']) => {
  switch (prio) {
    case 'URGENT':
      return <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-primary)' }}>URGENT</span>;
    case 'HIGH':
      return <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-primary)' }}>HIGH</span>;
    case 'MEDIUM':
      return <span style={{ fontSize: '0.7rem', fontWeight: 500, color: 'var(--text-secondary)' }}>MEDIUM</span>;
    default:
      return <span style={{ fontSize: '0.7rem', fontWeight: 500, color: 'var(--text-muted)' }}>LOW</span>;
  }
};

export const getAnnouncementCategoryBadge = (cat?: string) => {
  let label = 'System Announcement';
  if (cat === 'PLATFORM_UPDATE') label = 'Platform Update';
  else if (cat === 'HELP_SUPPORT') label = 'Help & Support Message';
  else if (cat === 'MAINTENANCE') label = 'Maintenance Notice';

  return (
    <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
      {label}
    </span>
  );
};
