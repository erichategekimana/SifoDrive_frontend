import React from 'react';
import { Search } from 'lucide-react';

interface AuditFiltersBarProps {
  search: string;
  setSearch: (val: string) => void;
  actionFilter: string;
  setActionFilter: (val: string) => void;
  severityFilter: string;
  setSeverityFilter: (val: string) => void;
  dateFrom: string;
  setDateFrom: (val: string) => void;
  dateTo: string;
  setDateTo: (val: string) => void;
  includeReads: boolean;
  setIncludeReads: (val: boolean) => void;
  onReset: () => void;
}

const ACTION_OPTIONS = [
  'ADMIN_LOGIN',
  'ADMIN_LOGOUT',
  'USER_CREATED',
  'USER_ROLE_CHANGED',
  'USER_STATUS_CHANGED',
  'PASSWORD_RESET',
  'PASSWORD_CHANGED',
  'CONSENT_TOS',
  'CONSENT_PRIVACY',
  'PII_EXPORT',
  'NID_ACCESS',
  'NID_WRITE',
  'NID_PURGED',
  'DATA_RETENTION_RUN',
  'SYSTEM_CONFIG',
  'CONTENT_PUBLISHED',
  'QUESTION_CREATED',
  'COHORT_ASSIGNED',
  'BOOKING_CREATED',
  'BOOKING_LOCKED',
  'BOOKING_CONFIRMED',
  'BOOKING_STATE_CHANGED',
  'BOOKING_ACCESSED',
  'EXAM_STARTED',
  'EXAM_SUBMITTED',
  'EXAM_CERTIFIED',
  'EXAM_REJECTED',
];

const controlStyle: React.CSSProperties = {
  padding: '8px 10px',
  borderRadius: '8px',
  background: 'var(--bg-surface-elevated)',
  border: '1px solid var(--border-subtle)',
  color: 'var(--text-primary)',
  fontSize: '0.82rem',
};

export const AuditFiltersBar: React.FC<AuditFiltersBarProps> = ({
  search,
  setSearch,
  actionFilter,
  setActionFilter,
  severityFilter,
  setSeverityFilter,
  dateFrom,
  setDateFrom,
  dateTo,
  setDateTo,
  includeReads,
  setIncludeReads,
  onReset,
}) => {
  const hasFilters = Boolean(
    search || actionFilter !== 'ALL' || severityFilter !== 'ALL' || dateFrom || dateTo || includeReads
  );

  return (
    <div
      className="glass-panel"
      style={{
        padding: '14px 16px',
        borderRadius: '14px',
        border: '1px solid var(--border-subtle)',
        background: 'var(--bg-surface)',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: '11px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
              pointerEvents: 'none',
            }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search phone, action, or endpoint..."
            style={{ ...controlStyle, width: '100%', paddingLeft: '32px', boxSizing: 'border-box' }}
          />
        </div>

        <select value={actionFilter} onChange={(e) => setActionFilter(e.target.value)} style={controlStyle}>
          <option value="ALL">All Actions</option>
          {ACTION_OPTIONS.map((act) => (
            <option key={act} value={act}>
              {act.replace(/_/g, ' ')}
            </option>
          ))}
        </select>

        <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} style={controlStyle}>
          <option value="ALL">All Severities</option>
          <option value="CRITICAL">Critical</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          aria-label="From date"
          style={controlStyle}
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          aria-label="To date"
          style={controlStyle}
        />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={includeReads}
            onChange={(e) => setIncludeReads(e.target.checked)}
          />
          <span>Show access logs</span>
        </label>

        {hasFilters && (
          <button type="button" onClick={onReset} className="btn btn-secondary btn-sm" style={{ fontSize: '0.75rem', padding: '4px 10px' }}>
            Clear Filters
          </button>
        )}
      </div>
    </div>
  );
};
