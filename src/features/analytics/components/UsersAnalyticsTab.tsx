import React from 'react';
import type { AnalyticsUsers } from '../types';
import {
  SectionCard,
  StatCard,
  BarList,
  DonutChart,
  TrendChart,
  CHART_COLORS,
  SEMANTIC_COLORS,
} from './AnalyticsPrimitives';

interface UsersAnalyticsTabProps {
  users?: AnalyticsUsers | null;
  formatNumber: (val: number) => string;
}

export const UsersAnalyticsTab: React.FC<UsersAnalyticsTabProps> = ({
  users,
  formatNumber,
}) => {
  if (!users) {
    return (
      <SectionCard title="Users & Partners">
        <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>No user data available.</div>
      </SectionCard>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
        <StatCard
          label="Total Users"
          value={formatNumber(users.total_users)}
          delta={users.new_users_change_pct}
          sub={`${formatNumber(users.new_users)} new`}
          accent={SEMANTIC_COLORS.violet}
        />
        <StatCard
          label="2FA Adoption"
          value={`${users.two_factor.rate}%`}
          sub={`${formatNumber(users.two_factor.enabled)} / ${formatNumber(users.total_users)} enabled`}
          accent={SEMANTIC_COLORS.emerald}
        />
        <StatCard
          label="Institutions"
          value={formatNumber(users.institutions.total)}
          sub={`${users.institutions.approved} approved • ${users.institutions.pending} pending`}
          accent={SEMANTIC_COLORS.blue}
        />
        <StatCard
          label="Agents"
          value={formatNumber(users.agents.total)}
          sub={`${users.agents.approved} active • ${users.agents.pending} pending`}
          accent={SEMANTIC_COLORS.amber}
        />
      </div>

      <SectionCard title="Signup Trend" subtitle="New registrations grouped by period">
        <TrendChart
          points={users.signup_trend.map((p) => ({ label: p.period, value: p.count }))}
          primaryLabel="New Signups"
          primaryColor={SEMANTIC_COLORS.violet}
        />
      </SectionCard>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
        <SectionCard title="Users by Role">
          <BarList
            items={users.by_role.map((r, idx) => ({
              label: r.role.replace(/_/g, ' '),
              value: r.count,
              color: CHART_COLORS[idx % CHART_COLORS.length],
            }))}
          />
        </SectionCard>

        <SectionCard title="Account Status">
          <DonutChart
            centerLabel="Users"
            centerValue={formatNumber(users.total_users)}
            segments={users.by_status.map((s) => ({
              label: s.status.replace(/_/g, ' '),
              value: s.count,
              color:
                s.status === 'ACTIVE'
                  ? SEMANTIC_COLORS.emerald
                  : s.status === 'PENDING_VERIFICATION'
                  ? SEMANTIC_COLORS.amber
                  : s.status === 'BLACKLISTED' || s.status === 'SUSPENDED'
                  ? SEMANTIC_COLORS.rose
                  : SEMANTIC_COLORS.slate,
            }))}
          />
        </SectionCard>
      </div>
    </div>
  );
};
