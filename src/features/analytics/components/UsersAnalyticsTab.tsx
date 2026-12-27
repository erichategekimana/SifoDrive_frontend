import React from 'react';
import type { AnalyticsUsers } from '../types';
import { SectionCard, StatCard, BarList, TrendChart } from './AnalyticsPrimitives';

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
        />
        <StatCard
          label="2FA Adoption"
          value={`${users.two_factor.rate}%`}
          sub={`${formatNumber(users.two_factor.enabled)} enabled`}
        />
        <StatCard
          label="Institutions"
          value={formatNumber(users.institutions.total)}
          sub={`${users.institutions.approved} approved • ${users.institutions.pending} pending`}
        />
        <StatCard
          label="Agents"
          value={formatNumber(users.agents.total)}
          sub={`${users.agents.approved} active • ${users.agents.pending} pending`}
        />
      </div>

      <SectionCard title="Signup Trend" subtitle="New registrations grouped by period">
        <TrendChart
          points={users.signup_trend.map((p) => ({ label: p.period, value: p.count }))}
        />
      </SectionCard>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        <SectionCard title="Users by Role">
          <BarList
            items={users.by_role.map((r) => ({
              label: r.role.replace(/_/g, ' '),
              value: r.count,
            }))}
          />
        </SectionCard>

        <SectionCard title="Account Status">
          <BarList
            items={users.by_status.map((s) => ({
              label: s.status.replace(/_/g, ' '),
              value: s.count,
            }))}
          />
        </SectionCard>
      </div>
    </div>
  );
};
