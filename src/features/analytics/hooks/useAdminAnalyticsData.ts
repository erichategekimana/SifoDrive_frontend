import { useState, useEffect, useCallback } from 'react';
import { AdminService } from '../../../core/services/AdminService';
import { ResponseCache } from '../../../core/api/ResponseCache';
import { useToast } from '../../../context/ToastContext';
import type {
  PlatformAnalyticsData,
  AnalyticsTimeframe,
  AnalyticsTab,
} from '../types';

export const useAdminAnalyticsData = () => {
  const { showToast } = useToast();
  const adminService = AdminService.getInstance();

  const currentYear = new Date().getFullYear();
  const [timeframe, setTimeframe] = useState<AnalyticsTimeframe>('30d');
  const [year, setYear] = useState<number>(currentYear);
  const [customStart, setCustomStart] = useState<string>('');
  const [customEnd, setCustomEnd] = useState<string>('');
  const [activeTab, setActiveTab] = useState<AnalyticsTab>('finance');
  const [data, setData] = useState<PlatformAnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const fetchAnalytics = useCallback(
    async (opts?: { force?: boolean }) => {
      if (timeframe === 'custom' && (!customStart || !customEnd)) {
        return;
      }
      if (opts?.force) {
        ResponseCache.getInstance().invalidate('admin:analytics:');
      }
      setIsLoading(true);
      try {
        const res = (await adminService.getPlatformAnalytics({
          timeframe,
          year: ['q1', 'q2', 'q3', 'q4'].includes(timeframe) ? year : undefined,
          start: timeframe === 'custom' ? customStart : undefined,
          end: timeframe === 'custom' ? customEnd : undefined,
        })) as unknown as PlatformAnalyticsData;
        setData(res);
        // Ensure active tab is allowed for the signed-in role
        const allowed = res?.meta?.sections_allowed || [];
        if (allowed.length > 0 && !allowed.includes(activeTab)) {
          setActiveTab(allowed[0] as AnalyticsTab);
        }
      } catch (err: any) {
        showToast('Failed to load analytics: ' + (err?.message || ''), 'error');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [timeframe, year, customStart, customEnd]
  );

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchAnalytics({ force: true });
  };

  const handleExportJson = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sifodrive_analytics_${timeframe}_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Analytics exported (JSON)', 'success');
  };

  const handleExportCsv = () => {
    if (!data) return;
    const rows: string[][] = [['Section', 'Metric', 'Value']];
    const push = (sec: string, k: string, v: unknown) => {
      rows.push([sec, k, String(v ?? '')]);
    };

    push('Meta', 'Timeframe', data.meta.label);
    push('Meta', 'Generated At', data.meta.generated_at);
    push('Meta', 'Query Time (ms)', data.meta.query_time_ms);

    if (data.finance) {
      push('Finance', 'Gross Revenue (RWF)', data.finance.gross_revenue_rwf);
      push('Finance', 'Previous Revenue (RWF)', data.finance.previous_revenue_rwf);
      push('Finance', 'Transactions Total', data.finance.transactions.total);
      push('Finance', 'Transactions Success Rate (%)', data.finance.transactions.success_rate);
      push('Finance', 'Avg Ticket (RWF)', data.finance.avg_ticket_rwf);
      push('Finance', 'Tuition Paid', data.finance.tuition.paid);
      push('Finance', 'Tuition Unpaid', data.finance.tuition.unpaid);
      push('Finance', 'Tuition Sponsored', data.finance.tuition.by_method.SPONSORED);
      push('Finance', 'Commissions Lifetime Accrued (RWF)', data.finance.commissions.lifetime_accrued_rwf);
      push('Finance', 'Commissions Lifetime Paid (RWF)', data.finance.commissions.lifetime_paid_rwf);
    }
    if (data.students) {
      push('Students', 'Total Students', data.students.total_students);
      push('Students', 'New Students', data.students.new_students);
      push('Students', 'Exam Pass Rate (%)', data.students.exams.pass_rate);
      push('Students', 'Certificates Issued', data.students.exams.certificates_issued);
      push('Students', 'Attendance Rate (%)', data.students.attendance.attendance_rate);
    }
    if (data.users) {
      push('Users', 'Total Users', data.users.total_users);
      push('Users', 'New Users', data.users.new_users);
      push('Users', '2FA Adoption (%)', data.users.two_factor.rate);
    }
    if (data.apps) {
      push('Apps', 'Bookings Total', data.apps.bookings.total);
      push('Apps', 'Bookings Completed', data.apps.bookings.completed);
      push('Apps', 'SMS API Clients Active', data.apps.sms_api_clients.active);
      push('Apps', 'Courses Total', data.apps.lms_content.courses_total);
    }
    if (data.operations) {
      push('Operations', 'DB Health', data.operations.health.status);
      push('Operations', 'DB Latency (ms)', data.operations.health.database_latency_ms);
      push('Operations', 'SMS Delivery Rate (%)', data.operations.sms.delivery_rate);
      push('Operations', 'Audit Alerts (WARN/ERR/CRIT)', data.operations.audit.alerts_total);
    }

    const csv = rows
      .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sifodrive_analytics_${timeframe}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Analytics exported (CSV)', 'success');
  };

  const formatCurrency = (val: number) =>
    `${new Intl.NumberFormat('en-RW', { maximumFractionDigits: 0 }).format(val || 0)} RWF`;

  const formatNumber = (val: number) =>
    new Intl.NumberFormat('en-US').format(val || 0);

  return {
    timeframe,
    setTimeframe,
    year,
    setYear,
    customStart,
    setCustomStart,
    customEnd,
    setCustomEnd,
    activeTab,
    setActiveTab,
    data,
    isLoading,
    isRefreshing,
    handleRefresh,
    handleExportJson,
    handleExportCsv,
    formatCurrency,
    formatNumber,
  };
};
