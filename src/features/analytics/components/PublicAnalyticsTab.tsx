import React from 'react';
import type { AnalyticsPublic } from '../types';
import {
  SectionCard,
  StatCard,
  BarList,
  DonutChart,
  TrendChart,
  CHART_COLORS,
  SEMANTIC_COLORS,
} from './AnalyticsPrimitives';

interface PublicAnalyticsTabProps {
  pub?: AnalyticsPublic | null;
  formatCurrency: (val: number) => string;
  formatNumber: (val: number) => string;
}

export const PublicAnalyticsTab: React.FC<PublicAnalyticsTabProps> = ({
  pub,
  formatCurrency,
  formatNumber,
}) => {
  if (!pub) {
    return (
      <SectionCard title="Public Pages & Exams">
        <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>No public analytics data available.</div>
      </SectionCard>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Clean uncolored summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px' }}>
        <StatCard
          label="Page Views"
          value={formatNumber(pub.visits.total_page_views)}
          sub="cookie-free tracking"
        />
        <StatCard
          label="Unique Visits"
          value={formatNumber(pub.visits.unique_sessions)}
          sub="anonymous sessions"
        />
        <StatCard
          label="Exams Bought"
          value={formatNumber(pub.exam_purchases.count)}
          sub={`${formatNumber(pub.exam_purchases.credits_sold)} credits sold`}
        />
        <StatCard
          label="Exam Revenue"
          value={formatCurrency(pub.exam_purchases.revenue_rwf)}
          sub="settled purchases"
        />
        <StatCard
          label="Public Pass Rate"
          value={`${pub.public_exams.pass_rate}%`}
          sub={`${pub.public_exams.passed}/${pub.public_exams.submitted} passed • avg ${pub.public_exams.avg_score}`}
        />
        <StatCard
          label="Partner Inquiries"
          value={formatNumber(pub.inquiries_count)}
          sub="submitted in period"
        />
      </div>

      {/* Visits Trend & Public Exam Pass/Fail */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
        <SectionCard title="Public Visits Trend" subtitle="Page views vs unique anonymous sessions">
          <TrendChart
            points={pub.visits.trend.map((t) => ({
              label: t.period,
              value: t.views,
              secondaryValue: t.sessions,
            }))}
            primaryLabel="Page Views"
            secondaryLabel="Unique Visits"
            primaryColor={SEMANTIC_COLORS.blue}
            secondaryColor={SEMANTIC_COLORS.teal}
            emptyText="No public visits recorded yet in this period."
          />
        </SectionCard>

        <SectionCard title="Public Exam Pass vs Fail" subtitle={`${pub.public_exams.total_attempts} total attempts`}>
          <DonutChart
            centerLabel="Submitted"
            centerValue={formatNumber(pub.public_exams.submitted)}
            segments={[
              { label: 'Passed', value: pub.public_exams.passed, color: SEMANTIC_COLORS.emerald },
              { label: 'Failed', value: pub.public_exams.failed, color: SEMANTIC_COLORS.rose },
            ]}
          />
        </SectionCard>
      </div>

      {/* Devices, Languages & Top Pages / Interactions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        <SectionCard title="Devices">
          <DonutChart
            centerLabel="Views"
            centerValue={formatNumber(pub.visits.total_page_views)}
            segments={pub.visits.by_device.map((d) => ({
              label: d.device.charAt(0).toUpperCase() + d.device.slice(1),
              value: d.count,
              color:
                d.device === 'mobile'
                  ? SEMANTIC_COLORS.emerald
                  : d.device === 'tablet'
                  ? SEMANTIC_COLORS.amber
                  : SEMANTIC_COLORS.blue,
            }))}
            emptyText="No device data recorded yet."
          />
        </SectionCard>

        <SectionCard title="Languages">
          <DonutChart
            centerLabel="Views"
            centerValue={formatNumber(pub.visits.total_page_views)}
            segments={pub.visits.by_language.map((l) => ({
              label: l.language === 'rw' ? 'Kinyarwanda (RW)' : 'English (EN)',
              value: l.count,
              color: l.language === 'rw' ? SEMANTIC_COLORS.violet : SEMANTIC_COLORS.teal,
            }))}
            emptyText="No language data recorded yet."
          />
        </SectionCard>

        <SectionCard title="Top Public Pages">
          <BarList
            items={pub.top_pages.map((p, idx) => ({
              label: p.page_path,
              value: p.views,
              displayValue: `${p.views} views`,
              meta: `${p.sessions} uniq`,
              color: CHART_COLORS[idx % CHART_COLORS.length],
            }))}
            emptyText="No page views recorded yet."
          />
        </SectionCard>
      </div>

      <SectionCard title="Most Interacted Tabs & Actions" subtitle="Anonymous tab/button clicks across public pages">
        <BarList
          items={pub.top_interactions.map((i, idx) => ({
            label: i.label,
            value: i.count,
            meta: i.event_type === 'CTA_CLICK' ? 'CTA' : 'Tab',
            color: CHART_COLORS[idx % CHART_COLORS.length],
          }))}
          emptyText="No tab or CTA interactions recorded yet."
        />
      </SectionCard>
    </div>
  );
};
