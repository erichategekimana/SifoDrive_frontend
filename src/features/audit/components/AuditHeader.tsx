import React from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import type { AuditIntegrityStats } from '../../../core/services/AdminService';

interface AuditHeaderProps {
  integrityStats: AuditIntegrityStats | null;
  isVerifying: boolean;
  isLoading: boolean;
  onRefresh: () => void;
  onVerify: () => void;
}

export const AuditHeader: React.FC<AuditHeaderProps> = ({
  integrityStats,
  isVerifying,
  isLoading,
  onRefresh,
  onVerify,
}) => {
  const checked = integrityStats !== null;
  const tamperedCount = integrityStats?.tampered_count ?? integrityStats?.failed ?? 0;
  const isTampered = checked && tamperedCount > 0;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
        <h1 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-primary)' }}>
          Audit Logs
        </h1>
        {checked && (
          <span
            style={{
              fontSize: '0.74rem',
              fontWeight: 700,
              color: isTampered ? '#ef4444' : '#10b981',
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
            }}
          >
            {isTampered
              ? `TAMPERED (${tamperedCount})`
              : `INTACT (${integrityStats.total_records ?? integrityStats.checked ?? 0} checked)`}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading}
          className="btn btn-secondary btn-sm"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>

        <button
          type="button"
          onClick={onVerify}
          disabled={isVerifying}
          className="btn btn-primary btn-sm"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <ShieldCheck size={14} />
          <span>{isVerifying ? 'Verifying...' : 'Verify Integrity'}</span>
        </button>
      </div>
    </div>
  );
};
