import React from 'react';
import { Server, Radio, RotateCcw, AlertTriangle } from 'lucide-react';
import { Badge } from '../../../components/common/Badge';
import type { GatewayStatusItem } from '../../../core/services/AdminService';

interface GatewayBannerProps {
  gatewayStatus: GatewayStatusItem | null;
  isPingingGateway: boolean;
  onPingGateway: () => void;
}

export const GatewayBanner: React.FC<GatewayBannerProps> = ({
  gatewayStatus,
  isPingingGateway,
  onPingGateway,
}) => {
  const providerLabel = gatewayStatus?.provider || 'Checking...';
  const endpointLabel = gatewayStatus?.send_endpoint || gatewayStatus?.endpoint || '—';
  const senderLabel = gatewayStatus?.sender_id || '—';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div
        className="glass-panel"
        style={{
          padding: '14px 18px',
          borderRadius: 'var(--radius-xl)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Server size={15} color="var(--primary)" />
            <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>Provider:</span>
            <strong style={{ fontSize: '0.84rem', color: 'var(--text-primary)' }}>{providerLabel}</strong>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Radio size={14} color={gatewayStatus?.connected ? 'var(--success)' : 'var(--danger)'} />
            <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>Endpoint:</span>
            <code
              style={{
                fontSize: '0.76rem',
                color: 'var(--text-primary)',
                background: 'var(--bg-surface-elevated)',
                padding: '2px 8px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-subtle)',
                wordBreak: 'break-all',
              }}
            >
              {endpointLabel}
            </code>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>Sender ID:</span>
            <Badge variant={gatewayStatus?.warning ? 'warning' : 'neutral'} style={{ fontFamily: 'monospace' }}>
              {senderLabel}
            </Badge>
          </div>
        </div>

        <button
          onClick={onPingGateway}
          disabled={isPingingGateway}
          className="btn btn-secondary btn-sm"
          style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem' }}
        >
          <RotateCcw size={13} className={isPingingGateway ? 'spin' : ''} />
          <span>{isPingingGateway ? 'Pinging...' : 'Ping Gateway'}</span>
        </button>
      </div>

      {gatewayStatus?.warning && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '10px 14px',
            borderRadius: 'var(--radius-md)',
            background: '#FFFBEB',
            border: '1px solid #FDE68A',
            color: '#92400E',
            fontSize: '0.82rem',
            lineHeight: 1.45,
          }}
        >
          <AlertTriangle size={16} style={{ flexShrink: 0 }} />
          <span>{gatewayStatus.warning}</span>
        </div>
      )}
    </div>
  );
};
