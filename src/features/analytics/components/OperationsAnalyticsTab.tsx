import React from 'react';
import type { AnalyticsOperations } from '../types';
import {
  SectionCard,
  StatCard,
  BarList,
  DonutChart,
  CHART_COLORS,
  SEMANTIC_COLORS,
} from './AnalyticsPrimitives';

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
          accent={operations.health.database_ok ? SEMANTIC_COLORS.emerald : SEMANTIC_COLORS.rose}
        />
        <StatCard
          label="SMS Delivery"
          value={`${operations.sms.delivery_rate}%`}
          sub={`${operations.sms.delivered} ok • ${operations.sms.failed} failed • ${operations.sms.pending} pending`}
          accent={SEMANTIC_COLORS.amber}
        />
        <StatCard
          label="Audit Events"
          value={formatNumber(operations.audit.total)}
          sub={`${operations.audit.info} info`}
          accent={SEMANTIC_COLORS.blue}
        />
        <StatCard
          label="Warnings & Errors"
          value={formatNumber(operations.audit.alerts_total)}
          sub={`${operations.audit.warning} warn • ${operations.audit.error} err • ${operations.audit.critical} crit`}
          accent={operations.audit.alerts_total > 0 ? SEMANTIC_COLORS.rose : SEMANTIC_COLORS.emerald}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        <SectionCard title="SMS Delivery Health">
          <DonutChart
            centerLabel="Total SMS"
            centerValue={formatNumber(operations.sms.total)}
            segments={[
              { label: 'Delivered / Sent', value: operations.sms.delivered, color: SEMANTIC_COLORS.emerald },
              { label: 'Pending', value: operations.sms.pending, color: SEMANTIC_COLORS.amber },
              { label: 'Failed', value: operations.sms.failed, color: SEMANTIC_COLORS.rose },
            ]}
          />
          {operations.sms.by_app.length > 0 && (
            <div style={{ paddingTop: '10px', borderTop: '1px solid var(--border-subtle)' }}>
              <BarList
                items={operations.sms.by_app.map((a, idx) => ({
                  label: a.source_app,
                  value: a.total,
                  meta: `${a.delivered} ok / ${a.failed} fail`,
                  color: CHART_COLORS[idx % CHART_COLORS.length],
                }))}
              />
            </div>
          )}
        </SectionCard>

        <SectionCard title="Audit Severity Breakdown">
          <DonutChart
            centerLabel="Events"
            centerValue={formatNumber(operations.audit.total)}
            segments={[
              { label: 'Info', value: operations.audit.info, color: SEMANTIC_COLORS.blue },
              { label: 'Warning', value: operations.audit.warning, color: SEMANTIC_COLORS.amber },
              { label: 'Error', value: operations.audit.error, color: SEMANTIC_COLORS.rose },
              { label: 'Critical', value: operations.audit.critical, color: '#991b1b' },
            ]}
          />
        </SectionCard>

        <SectionCard title="Top Audited Actions">
          <BarList
            items={operations.audit.top_actions.map((a, idx) => ({
              label: a.action,
              value: a.count,
              color: CHART_COLORS[idx % CHART_COLORS.length],
            }))}
          />
        </SectionCard>
      </div>

      {operations.sms.failure_reasons.length > 0 && (
        <SectionCard title="Top SMS Failure Reasons">
          <BarList
            items={operations.sms.failure_reasons.map((r) => ({
              label: r.reason,
              value: r.count,
              color: SEMANTIC_COLORS.rose,
            }))}
          />
        </SectionCard>
      )}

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
                            ? SEMANTIC_COLORS.rose
                            : SEMANTIC_COLORS.amber,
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
