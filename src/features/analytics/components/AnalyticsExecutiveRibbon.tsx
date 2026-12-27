import React from 'react';
import { DollarSign, Users, CheckCircle2, Award, MessageSquare, AlertTriangle } from 'lucide-react';
import type { AnalyticsExecutive } from '../types';
import { StatCard, SEMANTIC_COLORS } from './AnalyticsPrimitives';

interface AnalyticsExecutiveRibbonProps {
  executive?: AnalyticsExecutive;
  allowedSections: string[];
  formatCurrency: (val: number) => string;
  formatNumber: (val: number) => string;
}

export const AnalyticsExecutiveRibbon: React.FC<AnalyticsExecutiveRibbonProps> = ({
  executive,
  allowedSections,
  formatCurrency,
  formatNumber,
}) => {
  const canSeeFinance = allowedSections.includes('finance');
  const canSeeOps = allowedSections.includes('operations');

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
      {canSeeFinance && (
        <StatCard
          label="Gross Revenue"
          value={formatCurrency(executive?.gross_revenue_rwf || 0)}
          delta={executive?.revenue_change_pct}
          sub="vs previous period"
          accent={SEMANTIC_COLORS.blue}
          icon={<DollarSign size={15} />}
        />
      )}
      <StatCard
        label="Total Users"
        value={formatNumber(executive?.total_users || 0)}
        delta={executive?.new_users_change_pct}
        sub={`${formatNumber(executive?.new_users || 0)} new`}
        accent={SEMANTIC_COLORS.violet}
        icon={<Users size={15} />}
      />
      <StatCard
        label="Exam Pass Rate"
        value={`${executive?.exam_pass_rate ?? 0}%`}
        sub={`${formatNumber(executive?.total_students || 0)} students`}
        accent={SEMANTIC_COLORS.emerald}
        icon={<CheckCircle2 size={15} />}
      />
      <StatCard
        label="Certificates"
        value={formatNumber(executive?.certificates_issued || 0)}
        sub="issued in period"
        accent={SEMANTIC_COLORS.teal}
        icon={<Award size={15} />}
      />
      {canSeeOps && (
        <>
          <StatCard
            label="SMS Delivery"
            value={`${executive?.sms_delivery_rate ?? 0}%`}
            sub="gateway rate"
            accent={SEMANTIC_COLORS.amber}
            icon={<MessageSquare size={15} />}
          />
          <StatCard
            label="System Alerts"
            value={formatNumber(executive?.alerts_total || 0)}
            sub={executive?.health_status || 'UNKNOWN'}
            accent={(executive?.alerts_total || 0) > 0 ? SEMANTIC_COLORS.rose : SEMANTIC_COLORS.emerald}
            icon={<AlertTriangle size={15} />}
          />
        </>
      )}
    </div>
  );
};
