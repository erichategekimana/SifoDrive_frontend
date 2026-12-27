import React from 'react';
import type { AnalyticsFinance } from '../types';
import {
  SectionCard,
  StatCard,
  BarList,
  DonutChart,
  TrendChart,
  CHART_COLORS,
  SEMANTIC_COLORS,
} from './AnalyticsPrimitives';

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
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
        <StatCard
          label="Gross Revenue"
          value={formatCurrency(finance.gross_revenue_rwf)}
          delta={finance.revenue_change_pct}
          sub={`Avg ticket: ${formatCurrency(finance.avg_ticket_rwf)}`}
          accent={SEMANTIC_COLORS.blue}
        />
        <StatCard
          label="Transactions"
          value={formatNumber(finance.transactions.total)}
          sub={`${finance.transactions.success} ok • ${finance.transactions.success_rate}%`}
          accent={SEMANTIC_COLORS.emerald}
        />
        <StatCard
          label="Booking Value"
          value={formatCurrency(finance.bookings.total_value_rwf)}
          sub={`${finance.bookings.completed_count}/${finance.bookings.total_count} completed`}
          accent={SEMANTIC_COLORS.violet}
        />
        <StatCard
          label="Agent Commissions"
          value={formatCurrency(finance.commissions.lifetime_unpaid_rwf)}
          sub={`Unpaid • ${formatCurrency(finance.commissions.lifetime_paid_rwf)} paid`}
          accent={SEMANTIC_COLORS.amber}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
        <SectionCard title="Revenue Trend" subtitle="Total settled revenue vs MTN MoMo">
          <TrendChart
            points={finance.revenue_trend.map((p) => ({
              label: p.period,
              value: p.revenue,
              secondaryValue: p.momo,
            }))}
            primaryLabel="Total Revenue"
            secondaryLabel="MTN MoMo"
            primaryColor={SEMANTIC_COLORS.blue}
            secondaryColor={SEMANTIC_COLORS.emerald}
            formatValue={formatCurrency}
          />
        </SectionCard>

        <SectionCard title="Revenue by Stream" subtitle="Exact amounts, counts & percentage share">
          <DonutChart
            centerLabel="Total Gross"
            centerValue={formatCurrency(finance.gross_revenue_rwf)}
            segments={finance.fee_streams.map((s, idx) => ({
              label: s.key.replace(/_/g, ' '),
              value: s.amount,
              displayValue: `${formatCurrency(s.amount)} • ${s.count} tx`,
              color: CHART_COLORS[idx % CHART_COLORS.length],
            }))}
          />
        </SectionCard>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        <SectionCard title="Settlement Health">
          <DonutChart
            centerLabel="Total Tx"
            centerValue={formatNumber(finance.transactions.total)}
            segments={[
              { label: 'Successful', value: finance.transactions.success, color: SEMANTIC_COLORS.emerald },
              { label: 'Pending', value: finance.transactions.pending, color: SEMANTIC_COLORS.amber },
              { label: 'Failed', value: finance.transactions.failed, color: SEMANTIC_COLORS.rose },
            ]}
          />
          {finance.failure_reasons.length > 0 && (
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px', paddingTop: '8px', borderTop: '1px solid var(--border-subtle)' }}>
              <div style={{ fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.72rem', textTransform: 'uppercase' }}>Top Failure Reasons</div>
              {finance.failure_reasons.map((r) => (
                <div key={r.reason} style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.reason}</span>
                  <strong>{r.count}</strong>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title="Payment Providers">
          <BarList
            items={finance.providers.map((p, idx) => ({
              label: p.provider,
              value: p.amount,
              displayValue: formatCurrency(p.amount),
              meta: `${p.success_count}/${p.total_count} ok`,
              color: CHART_COLORS[idx % CHART_COLORS.length],
            }))}
          />
        </SectionCard>

        <SectionCard title="Tuition & Sponsorships" subtitle={`${finance.tuition.total} student profiles`}>
          <BarList
            showShare={false}
            items={[
              { label: 'Paid', value: finance.tuition.paid, color: SEMANTIC_COLORS.emerald },
              { label: 'Conditional', value: finance.tuition.conditional, color: SEMANTIC_COLORS.amber },
              { label: 'Unpaid', value: finance.tuition.unpaid, color: SEMANTIC_COLORS.rose },
              { label: 'MTN MoMo', value: finance.tuition.by_method.MOMO, color: SEMANTIC_COLORS.blue },
              { label: 'Bank Transfer', value: finance.tuition.by_method.BANK_TRANSFER, color: SEMANTIC_COLORS.violet },
              { label: 'Sponsored', value: finance.tuition.by_method.SPONSORED, color: SEMANTIC_COLORS.teal },
              { label: 'Exempt', value: finance.tuition.exempt, color: SEMANTIC_COLORS.slate },
            ]}
          />
        </SectionCard>
      </div>

      <SectionCard
        title="Agent Commissions by Service"
        subtitle={`Period accrued: ${formatCurrency(finance.commissions.period_accrued_rwf)} • Lifetime accrued: ${formatCurrency(finance.commissions.lifetime_accrued_rwf)}`}
      >
        <BarList
          items={finance.commissions.by_service.map((c, idx) => ({
            label: c.service_type.replace(/_/g, ' '),
            value: c.commission_rwf,
            displayValue: formatCurrency(c.commission_rwf),
            meta: `${c.count} record${c.count === 1 ? '' : 's'}`,
            color: CHART_COLORS[idx % CHART_COLORS.length],
          }))}
          emptyText="No agent commissions recorded in this period."
        />
      </SectionCard>
    </div>
  );
};
