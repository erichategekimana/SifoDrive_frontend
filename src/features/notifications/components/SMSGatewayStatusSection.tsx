import React from 'react';
import { RotateCcw, AlertTriangle } from 'lucide-react';
import { Badge } from '../../../components/common/Badge';
import type { GatewayStatusItem } from '../../../core/services/AdminService';

interface SMSGatewayStatusSectionProps {
  gatewayStatus: GatewayStatusItem | null;
  isPingingGateway: boolean;
  onPingGateway: () => void;
}

export const SMSGatewayStatusSection: React.FC<SMSGatewayStatusSectionProps> = ({
  gatewayStatus,
  isPingingGateway,
  onPingGateway,
}) => {
  const tokenConfigured = gatewayStatus?.token_configured ?? Boolean(gatewayStatus?.connected);
  const authLabel = gatewayStatus?.connected
    ? 'Bearer Token Verified'
    : tokenConfigured
    ? 'Token Set (Auth / Network Error)'
    : 'Token Missing';
  const authColor = gatewayStatus?.connected ? 'var(--success)' : 'var(--danger)';

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', alignItems: 'start' }}>
      <div className="glass-panel" style={{ padding: '24px', borderRadius: 'var(--radius-2xl)' }}>
        <h3 style={{ margin: '0 0 16px 0', fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)' }}>
          Gateway Configuration
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: '12px',
              padding: '10px 14px',
              background: 'var(--bg-surface-elevated)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              fontSize: '0.84rem',
            }}
          >
            <span style={{ color: 'var(--text-secondary)' }}>Provider:</span>
            <strong style={{ color: 'var(--text-primary)' }}>{gatewayStatus?.provider || '—'}</strong>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: '12px',
              padding: '10px 14px',
              background: 'var(--bg-surface-elevated)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              fontSize: '0.84rem',
            }}
          >
            <span style={{ color: 'var(--text-secondary)' }}>Send Endpoint:</span>
            <code style={{ color: 'var(--text-primary)', wordBreak: 'break-all', textAlign: 'right' }}>
              {gatewayStatus?.send_endpoint || gatewayStatus?.endpoint || '—'}
            </code>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: '12px',
              padding: '10px 14px',
              background: 'var(--bg-surface-elevated)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              fontSize: '0.84rem',
            }}
          >
            <span style={{ color: 'var(--text-secondary)' }}>Sender ID:</span>
            <strong style={{ color: 'var(--text-primary)', fontFamily: 'monospace' }}>
              {gatewayStatus?.sender_id || '—'}
            </strong>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: '12px',
              padding: '10px 14px',
              background: 'var(--bg-surface-elevated)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              fontSize: '0.84rem',
            }}
          >
            <span style={{ color: 'var(--text-secondary)' }}>Authentication:</span>
            <span style={{ color: authColor, fontWeight: 700 }}>{authLabel}</span>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: '12px',
              padding: '10px 14px',
              background: 'var(--bg-surface-elevated)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              fontSize: '0.84rem',
            }}
          >
            <span style={{ color: 'var(--text-secondary)' }}>Connection Status:</span>
            <Badge variant={gatewayStatus?.connected ? 'success' : 'danger'}>
              {gatewayStatus?.connected ? 'ONLINE' : 'OFFLINE'}
            </Badge>
          </div>

          {gatewayStatus?.warning && (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px',
                padding: '10px 12px',
                borderRadius: 'var(--radius-md)',
                background: '#FFFBEB',
                border: '1px solid #FDE68A',
                color: '#92400E',
                fontSize: '0.8rem',
                lineHeight: 1.45,
              }}
            >
              <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{gatewayStatus.warning}</span>
            </div>
          )}

          <button
            onClick={onPingGateway}
            disabled={isPingingGateway}
            className="btn btn-primary"
            style={{ marginTop: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
          >
            <RotateCcw size={15} className={isPingingGateway ? 'spin' : ''} />
            <span>{isPingingGateway ? 'Verifying Gateway...' : 'Run Gateway Health Check'}</span>
          </button>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '24px', borderRadius: 'var(--radius-2xl)' }}>
        <h4 style={{ margin: '0 0 12px 0', fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
          Diagnostic Response
        </h4>
        <div
          style={{
            background: 'var(--bg-surface-elevated)',
            padding: '14px',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border-subtle)',
            fontFamily: 'monospace',
            fontSize: '0.78rem',
            color: 'var(--text-primary)',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            lineHeight: 1.5,
          }}
        >
          {JSON.stringify(gatewayStatus || { message: 'No diagnostic run yet' }, null, 2)}
        </div>
      </div>
    </div>
  );
};
