import React from 'react';
import { X } from 'lucide-react';
import { Spinner } from '../../../components/common/Spinner';
import type { AuditLogItem } from '../../../core/services/AdminService';

interface AuditDetailModalProps {
  log: AuditLogItem | null;
  isLoading: boolean;
  onClose: () => void;
}

const labelStyle: React.CSSProperties = {
  fontSize: '0.7rem',
  fontWeight: 700,
  color: 'var(--text-muted)',
  textTransform: 'uppercase',
  marginBottom: '3px',
};

const valueStyle: React.CSSProperties = {
  fontSize: '0.84rem',
  color: 'var(--text-primary)',
  wordBreak: 'break-word',
};

export const AuditDetailModal: React.FC<AuditDetailModalProps> = ({
  log,
  isLoading,
  onClose,
}) => {
  if (!log) return null;

  const when = log.timestamp || log.created_at;
  const whoPhone = log.actor_phone || (log.performed_by_id ? log.performed_by_phone : null) || 'System';

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0, 0, 0, 0.6)',
        backdropFilter: 'blur(6px)',
        padding: '16px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: '620px',
          maxHeight: '90vh',
          overflowY: 'auto',
          borderRadius: '16px',
          padding: '22px 26px',
          border: '1px solid var(--border-medium)',
          background: 'var(--bg-surface)',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
          <div>
            <div style={{ fontSize: '0.74rem', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', color: 'var(--text-muted)', fontWeight: 600 }}>
              {log.action} • {log.severity}
            </div>
            <h3 style={{ margin: '4px 0 0 0', fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)' }}>
              {log.summary || log.action.replace(/_/g, ' ')}
            </h3>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              {when ? new Date(when).toLocaleString('en-RW') : '—'}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
          >
            <X size={20} />
          </button>
        </div>

        {isLoading && (
          <div style={{ padding: '8px 0' }}>
            <Spinner size={18} message="Loading details..." />
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '14px',
            padding: '14px 16px',
            borderRadius: '12px',
            border: '1px solid var(--border-subtle)',
            background: 'var(--bg-surface-elevated)',
          }}
        >
          <div>
            <div style={labelStyle}>Who (Phone)</div>
            <div style={{ ...valueStyle, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', fontWeight: 600 }}>
              {whoPhone}
            </div>
          </div>
          <div>
            <div style={labelStyle}>Role</div>
            <div style={{ ...valueStyle, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', fontSize: '0.78rem' }}>
              {log.actor_role || '—'}
            </div>
          </div>
          <div>
            <div style={labelStyle}>Target Phone</div>
            <div style={{ ...valueStyle, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', fontSize: '0.8rem' }}>
              {log.target_phone || '—'}
            </div>
          </div>
          <div>
            <div style={labelStyle}>Object</div>
            <div style={valueStyle}>
              {[log.object_type, log.object_id].filter(Boolean).join(' • ') || '—'}
            </div>
          </div>
          <div>
            <div style={labelStyle}>Endpoint</div>
            <div style={{ ...valueStyle, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', fontSize: '0.76rem' }}>
              {[log.http_method, log.endpoint].filter(Boolean).join(' ') || '—'}
            </div>
          </div>
          <div>
            <div style={labelStyle}>IP Address</div>
            <div style={{ ...valueStyle, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', fontSize: '0.78rem' }}>
              {log.ip_address || '—'}
            </div>
          </div>
          <div>
            <div style={labelStyle}>Request ID</div>
            <div style={{ ...valueStyle, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', fontSize: '0.74rem' }}>
              {log.request_id || '—'}
            </div>
          </div>
          <div>
            <div style={labelStyle}>Hash Check</div>
            <div
              style={{
                ...valueStyle,
                fontWeight: 700,
                color:
                  log.hash_valid === true
                    ? '#10b981'
                    : log.hash_valid === false
                    ? '#f43f5e'
                    : 'var(--text-muted)',
              }}
            >
              {log.hash_valid === true ? 'Valid' : log.hash_valid === false ? 'Invalid' : 'Unverified'}
            </div>
          </div>
        </div>

        {log.user_agent && (
          <div>
            <div style={labelStyle}>User Agent</div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', wordBreak: 'break-all' }}>
              {log.user_agent}
            </div>
          </div>
        )}

        {log.context && Object.keys(log.context).length > 0 && (
          <div>
            <div style={labelStyle}>Context</div>
            <pre
              style={{
                margin: 0,
                padding: '12px',
                borderRadius: '10px',
                border: '1px solid var(--border-subtle)',
                background: 'var(--bg-surface-elevated)',
                fontSize: '0.75rem',
                color: 'var(--text-primary)',
                overflowX: 'auto',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {JSON.stringify(log.context, null, 2)}
            </pre>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '6px', borderTop: '1px solid var(--border-subtle)' }}>
          <button type="button" onClick={onClose} className="btn btn-secondary btn-sm">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
