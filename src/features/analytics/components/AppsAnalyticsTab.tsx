import React from 'react';
import type { AnalyticsApps } from '../types';
import {
  SectionCard,
  StatCard,
  BarList,
  DonutChart,
  CHART_COLORS,
  SEMANTIC_COLORS,
} from './AnalyticsPrimitives';

interface AppsAnalyticsTabProps {
  apps?: AnalyticsApps | null;
  formatNumber: (val: number) => string;
}

export const AppsAnalyticsTab: React.FC<AppsAnalyticsTabProps> = ({
  apps,
  formatNumber,
}) => {
  if (!apps) {
    return (
      <SectionCard title="Apps & Services">
        <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>No apps data available.</div>
      </SectionCard>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
        <StatCard
          label="Bookings"
          value={formatNumber(apps.bookings.total)}
          sub={`${apps.bookings.completed} completed (${apps.bookings.completion_rate}%)`}
          accent={SEMANTIC_COLORS.blue}
        />
        <StatCard
          label="Public Exams"
          value={formatNumber(apps.public_exams.total_attempts)}
          sub={`${apps.public_exams.passed}/${apps.public_exams.submitted} passed (${apps.public_exams.pass_rate}%)`}
          accent={SEMANTIC_COLORS.emerald}
        />
        <StatCard
          label="SMS API Apps"
          value={formatNumber(apps.sms_api_clients.total)}
          sub={`${apps.sms_api_clients.active} active • ${formatNumber(apps.sms_api_clients.total_sent)} sent`}
          accent={SEMANTIC_COLORS.violet}
        />
        <StatCard
          label="LMS & Classes"
          value={formatNumber(apps.lms_content.courses_total)}
          sub={`${apps.lms_content.active_cohorts} active cohorts`}
          accent={SEMANTIC_COLORS.teal}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        <SectionCard title="Bookings by Status">
          <DonutChart
            centerLabel="Bookings"
            centerValue={formatNumber(apps.bookings.total)}
            segments={[
              { label: 'Pending', value: apps.bookings.pending, color: SEMANTIC_COLORS.amber },
              { label: 'Processing', value: apps.bookings.processing, color: SEMANTIC_COLORS.blue },
              { label: 'Slots Unavailable', value: apps.bookings.slots_unavailable, color: SEMANTIC_COLORS.violet },
              { label: 'Completed', value: apps.bookings.completed, color: SEMANTIC_COLORS.emerald },
              { label: 'Cancelled', value: apps.bookings.cancelled, color: SEMANTIC_COLORS.rose },
            ]}
          />
        </SectionCard>

        <SectionCard title="Bookings by District">
          <BarList
            items={apps.bookings.by_district.map((d, idx) => ({
              label: d.district,
              value: d.count,
              color: CHART_COLORS[idx % CHART_COLORS.length],
            }))}
          />
        </SectionCard>

        <SectionCard title="LMS Content & Live Classes">
          <BarList
            showShare={false}
            items={[
              { label: 'Courses', value: apps.lms_content.courses_total, color: SEMANTIC_COLORS.blue },
              { label: 'Active Cohorts', value: apps.lms_content.active_cohorts, color: SEMANTIC_COLORS.teal },
              { label: 'Live Classes (Scheduled)', value: apps.lms_content.live_classes_scheduled, color: SEMANTIC_COLORS.amber },
              { label: 'Live Classes (Completed)', value: apps.lms_content.live_classes_completed, color: SEMANTIC_COLORS.emerald },
              { label: 'Announcements', value: apps.lms_content.announcements_count, color: SEMANTIC_COLORS.violet },
              { label: 'Discussions', value: apps.lms_content.discussions_count, color: SEMANTIC_COLORS.rose },
            ]}
          />
        </SectionCard>
      </div>

      <SectionCard title="Connected External SMS Apps">
        {apps.sms_api_clients.apps.length === 0 ? (
          <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>No external SMS API clients registered.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)', fontSize: '0.74rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '10px 12px' }}>App</th>
                  <th style={{ padding: '10px 12px' }}>Slug</th>
                  <th style={{ padding: '10px 12px' }}>Status</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Sent</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Daily Limit</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Last Used</th>
                </tr>
              </thead>
              <tbody>
                {apps.sms_api_clients.apps.map((c) => (
                  <tr key={c.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--text-primary)' }}>{c.name}</td>
                    <td style={{ padding: '10px 12px', color: 'var(--text-secondary)', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', fontSize: '0.78rem' }}>{c.app_slug}</td>
                    <td style={{ padding: '10px 12px', color: c.is_active ? SEMANTIC_COLORS.emerald : 'var(--text-muted)', fontWeight: 600 }}>
                      {c.is_active ? 'Active' : 'Disabled'}
                    </td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-primary)', fontWeight: 600 }}>{c.total_sent_count}</td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-secondary)' }}>{c.daily_limit}</td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                      {c.last_used_at ? new Date(c.last_used_at).toLocaleDateString('en-RW') : 'Never'}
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
