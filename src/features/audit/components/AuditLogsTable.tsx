import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Spinner } from '../../../components/common/Spinner';
import type { AuditLogItem, PaginatedResult } from '../../../core/services/AdminService';

interface AuditLogsTableProps {
  logsData: PaginatedResult<AuditLogItem>;
  isLoading: boolean;
  page: number;
  pageSize?: number;
  setPage: (p: number | ((prev: number) => number)) => void;
  onSelectLog: (log: AuditLogItem) => void;
}

const getSeverityColor = (severity: string) => {
  switch (severity) {
    case 'CRITICAL':
    case 'HIGH':
      return '#f43f5e';
    case 'MEDIUM':
    case 'WARNING':
      return '#f59e0b';
    default:
      return 'var(--text-muted)';
  }
};

export const AuditLogsTable: React.FC<AuditLogsTableProps> = ({
  logsData,
  isLoading,
  page,
  pageSize = 25,
  setPage,
  onSelectLog,
}) => {
  const totalPages = Math.max(1, Math.ceil((logsData.count || 0) / pageSize));

  return (
    <div
      className="glass-panel"
      style={{
        borderRadius: '14px',
        border: '1px solid var(--border-subtle)',
        background: 'var(--bg-surface)',
        overflow: 'hidden',
      }}
    >
      {isLoading ? (
        <div style={{ padding: '48px 0', display: 'flex', justifyContent: 'center' }}>
          <Spinner message="Loading audit logs..." />
        </div>
      ) : logsData.results.length === 0 ? (
        <div style={{ padding: '48px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
          No audit events match your filters.
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
            <thead>
              <tr style={{ background: 'var(--bg-surface-elevated)', borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)', fontSize: '0.74rem', textTransform: 'uppercase' }}>
                <th style={{ padding: '12px 14px' }}>When</th>
                <th style={{ padding: '12px 14px' }}>Who</th>
                <th style={{ padding: '12px 14px' }}>What</th>
                <th style={{ padding: '12px 14px' }}>Target</th>
                <th style={{ padding: '12px 14px', textAlign: 'right' }}>Severity</th>
              </tr>
            </thead>
            <tbody>
              {logsData.results.map((log) => {
                const when = log.timestamp || log.created_at;
                const whoPhone = log.actor_phone || (log.performed_by_id ? log.performed_by_phone : null) || 'System';
                const targetDisplay =
                  log.target_phone ||
                  (log.object_type || log.object_id ? [log.object_type, log.object_id].filter(Boolean).join(' #') : null) ||
                  log.endpoint ||
                  '—';

                return (
                  <tr
                    key={log.id}
                    onClick={() => onSelectLog(log)}
                    style={{
                      borderBottom: '1px solid var(--border-subtle)',
                      cursor: 'pointer',
                    }}
                  >
                    <td style={{ padding: '12px 14px', color: 'var(--text-muted)', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                      {when ? new Date(when).toLocaleString('en-RW') : '—'}
                    </td>

                    <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                      <div style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.8rem' }}>
                        {whoPhone}
                      </div>
                      {log.actor_role && (
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', letterSpacing: '0.03em' }}>
                          {log.actor_role}
                        </div>
                      )}
                    </td>

                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                        {log.summary || log.action.replace(/_/g, ' ')}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace' }}>
                        {log.action}
                      </div>
                    </td>

                    <td style={{ padding: '12px 14px', color: 'var(--text-secondary)', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', fontSize: '0.76rem', maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {targetDisplay}
                    </td>

                    <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 700, fontSize: '0.74rem', color: getSeverityColor(log.severity), whiteSpace: 'nowrap' }}>
                      {log.severity}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {logsData.count > pageSize && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '12px 16px',
            borderTop: '1px solid var(--border-subtle)',
            fontSize: '0.8rem',
            color: 'var(--text-muted)',
          }}
        >
          <span>
            Page {page} of {totalPages} • {logsData.count.toLocaleString()} events
          </span>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 8px' }}
            >
              <ChevronLeft size={14} />
              <span>Prev</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 8px' }}
            >
              <span>Next</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
