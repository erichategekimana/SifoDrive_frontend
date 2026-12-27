import React from 'react';
import type { AnalyticsFinance } from '../types';
import { SectionCard, StatCard, BarList, TrendChart } from './AnalyticsPrimitives';

interface FinanceAnalyticsTabProps {
  finance?: AnalyticsFinance | null;
  formatCurrency: (val: number) => string;
  formatNumber: (val: number) => string;
}

export const FinanceAnalyticsTab: React.FC<FinanceAnalyticsTabProps> = ({
  finance,
  formatCurrency,
  formatNumber,
}) => {
  if (!finance) {
    return (
      <SectionCard title="Finance">
        <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>No finance data available.</div>
      </SectionCard>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Top KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
        <StatCard
          label="Gross Revenue"
          value={formatCurrency(finance.gross_revenue_rwf)}
          delta={finance.revenue_change_pct}
          sub={`Avg ticket: ${formatCurrency(finance.avg_ticket_rwf)}`}
        />
        <StatCard
          label="Transactions"
          value={formatNumber(finance.transactions.total)}
          sub={`${finance.transactions.success_rate}% successful`}
        />
        <StatCard
          label="Booking Value"
          value={formatCurrency(finance.bookings.total_value_rwf)}
          sub={`${finance.bookings.completed_count}/${finance.bookings.total_count} completed`}
        />
        <StatCard
          label="Agent Commissions"
          value={formatCurrency(finance.commissions.lifetime_unpaid_rwf)}
          sub={`Unpaid • ${formatCurrency(finance.commissions.lifetime_paid_rwf)} paid`}
        />
      </div>

      {/* Revenue Trend & Fee Streams */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
        <SectionCard title="Revenue Trend" subtitle="Settled transactions grouped by period">
          <TrendChart
            points={finance.revenue_trend.map((p) => ({ label: p.period, value: p.revenue }))}
            formatValue={formatCurrency}
          />
        </SectionCard>

        <SectionCard title="Revenue by Stream" subtitle="Tuition, practice exams, bookings & other fees">
          <BarList
            items={finance.fee_streams.map((s) => ({
              label: s.key.replace(/_/g, ' '),
              value: s.amount,
              displayValue: formatCurrency(s.amount),
              meta: `${s.percentage}%`,
            }))}
          />
        </SectionCard>
      </div>

      {/* Settlement Health, Providers & Tuition */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        <SectionCard title="Settlement Health">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', textAlign: 'center' }}>
            <div style={{ padding: '12px', borderRadius: '10px', background: 'var(--bg-surface-elevated)', border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Success</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--success, #10b981)' }}>{finance.transactions.success}</div>
            </div>
            <div style={{ padding: '12px', borderRadius: '10px', background: 'var(--bg-surface-elevated)', border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Pending</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--warning, #f59e0b)' }}>{finance.transactions.pending}</div>
            </div>
            <div style={{ padding: '12px', borderRadius: '10px', background: 'var(--bg-surface-elevated)', border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Failed</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--danger, #ef4444)' }}>{finance.transactions.failed}</div>
            </div>
          </div>
          {finance.failure_reasons.length > 0 && (
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.72rem', textTransform: 'uppercase' }}>Top Failure Reasons</div>
              {finance.failure_reasons.map((r) => (
                <div key={r.reason} style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.reason}</span>
                  <span>{r.count}</span>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title="Payment Providers">
          <BarList
            items={finance.providers.map((p) => ({
              label: p.provider,
              value: p.amount,
              displayValue: formatCurrency(p.amount),
              meta: `${p.success_count}/${p.total_count} ok`,
            }))}
          />
        </SectionCard>

        <SectionCard title="Tuition & Sponsorships" subtitle={`${finance.tuition.total} student profiles`}>
          <BarList
            items={[
              { label: 'Paid', value: finance.tuition.paid },
              { label: 'Conditional', value: finance.tuition.conditional },
              { label: 'Unpaid', value: finance.tuition.unpaid },
              { label: 'MTN MoMo', value: finance.tuition.by_method.MOMO },
              { label: 'Bank Transfer', value: finance.tuition.by_method.BANK_TRANSFER },
              { label: 'Sponsored', value: finance.tuition.by_method.SPONSORED },
              { label: 'Exempt', value: finance.tuition.exempt },
            ]}
          />
        </SectionCard>
      </div>

      {/* Commissions by Service */}
      <SectionCard
        title="Agent Commissions by Service"
        subtitle={`Period accrued: ${formatCurrency(finance.commissions.period_accrued_rwf)} • Lifetime accrued: ${formatCurrency(finance.commissions.lifetime_accrued_rwf)}`}
      >
        <BarList
          items={finance.commissions.by_service.map((c) => ({
            label: c.service_type.replace(/_/g, ' '),
            value: c.commission_rwf,
            displayValue: formatCurrency(c.commission_rwf),
            meta: `${c.count} record${c.count === 1 ? '' : 's'}`,
          }))}
          emptyText="No agent commissions recorded in this period."
        />
      </SectionCard>
    </div>
  );
};
