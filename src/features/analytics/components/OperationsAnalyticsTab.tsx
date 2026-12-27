import React from 'react';
import type { AnalyticsOperations } from '../types';
import { SectionCard, StatCard, BarList } from './AnalyticsPrimitives';

interface OperationsAnalyticsTabProps {
  operations?: AnalyticsOperations | null;
  formatNumber: (val: number) => string;
}

export const OperationsAnalyticsTab: React.FC<OperationsAnalyticsTabProps> = ({
  operations,
  formatNumber,
}) => {
  if (!operations) {
    return (
      <SectionCard title="System & Errors">
        <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>No operations data available.</div>
      </SectionCard>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
        <StatCard
          label="System Health"
          value={operations.health.status}
          sub={`DB ping: ${operations.health.database_latency_ms} ms`}
        />
        <StatCard
          label="SMS Delivery"
          value={`${operations.sms.delivery_rate}%`}
          sub={`${operations.sms.delivered} ok • ${operations.sms.failed} failed`}
        />
        <StatCard
          label="Audit Events"
          value={formatNumber(operations.audit.total)}
          sub={`${operations.audit.info} info`}
        />
        <StatCard
          label="Warnings & Errors"
          value={formatNumber(operations.audit.alerts_total)}
          sub={`${operations.audit.error} error • ${operations.audit.critical} critical`}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        <SectionCard title="SMS Health by Source App">
          <BarList
            items={operations.sms.by_app.map((a) => ({
              label: a.source_app,
              value: a.total,
              meta: `${a.delivered} ok / ${a.failed} fail`,
            }))}
          />
          {operations.sms.failure_reasons.length > 0 && (
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px', paddingTop: '8px', borderTop: '1px solid var(--border-subtle)' }}>
              <div style={{ fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.72rem', textTransform: 'uppercase' }}>Top SMS Errors</div>
              {operations.sms.failure_reasons.map((r) => (
                <div key={r.reason} style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.reason}</span>
                  <span>{r.count}</span>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title="Audit Severity Breakdown">
          <BarList
            items={[
              { label: 'Info', value: operations.audit.info },
              { label: 'Warning', value: operations.audit.warning },
              { label: 'Error', value: operations.audit.error },
              { label: 'Critical', value: operations.audit.critical },
            ]}
          />
        </SectionCard>

        <SectionCard title="Top Audited Actions">
          <BarList
            items={operations.audit.top_actions.map((a) => ({
              label: a.action,
              value: a.count,
            }))}
          />
        </SectionCard>
      </div>

      <SectionCard title="Recent Warnings, Errors & Critical Events">
        {operations.audit.recent_alerts.length === 0 ? (
          <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>No warnings or errors in selected period.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)', fontSize: '0.72rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '10px 12px' }}>Severity</th>
                  <th style={{ padding: '10px 12px' }}>Action</th>
                  <th style={{ padding: '10px 12px' }}>Endpoint</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {operations.audit.recent_alerts.map((ev) => (
                  <tr key={ev.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td
                      style={{
                        padding: '10px 12px',
                        fontWeight: 700,
                        color:
                          ev.severity === 'CRITICAL' || ev.severity === 'ERROR'
                            ? 'var(--danger, #ef4444)'
                            : 'var(--warning, #f59e0b)',
                      }}
                    >
                      {ev.severity}
                    </td>
                    <td style={{ padding: '10px 12px', color: 'var(--text-primary)', fontWeight: 600 }}>{ev.action}</td>
                    <td style={{ padding: '10px 12px', color: 'var(--text-secondary)', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', fontSize: '0.76rem' }}>
                      {[ev.http_method, ev.endpoint].filter(Boolean).join(' ') || '—'}
                    </td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: '0.76rem', whiteSpace: 'nowrap' }}>
                      {ev.timestamp ? new Date(ev.timestamp).toLocaleString('en-RW') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
};
