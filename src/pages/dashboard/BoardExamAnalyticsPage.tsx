import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw } from 'lucide-react';
import { useTranslation } from '../../context/I18nContext';
import { AdminService } from '../../core/services/AdminService';
import { Spinner } from '../../components/common/Spinner';
import { useToast } from '../../context/ToastContext';

interface GroupMetrics {
  total: number;
  submitted: number;
  passed: number;
  failed: number;
  pass_rate: number;
  avg_score: number;
  flagged: number;
  flagged_rate: number;
}

interface DailyPoint {
  date: string;
  total: number;
  passed: number;
  student: number;
  public: number;
}

interface AnalyticsPayload {
  overall: GroupMetrics;
  student: GroupMetrics;
  public: GroupMetrics;
  stage_counts: {
    board_review: number;
    flagged: number;
    training_review: number;
    system_review: number;
    approved: number;
    published: number;
    rejected: number;
  };
  top_violations: Array<{ event_type: string; count: number }>;
  cohorts: Array<{
    cohort_id: string;
    cohort_name: string;
    total: number;
    passed: number;
    pass_rate: number;
    flagged: number;
    avg_score: number;
  }>;
  daily_trend?: DailyPoint[];
}

const DonutChart: React.FC<{
  passed: number;
  failed: number;
  total: number;
  passRate: number;
  accent: string;
}> = ({ passed, failed, total, passRate, accent }) => {
  const size = 104;
  const stroke = 12;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const other = Math.max(0, total - passed - failed);
  const safeTotal = Math.max(total, 1);

  const passLen = (passed / safeTotal) * circumference;
  const failLen = (failed / safeTotal) * circumference;
  const otherLen = (other / safeTotal) * circumference;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ flexShrink: 0 }}>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="var(--bg-surface-elevated)"
        strokeWidth={stroke}
      />
      {total > 0 && (
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          {other > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="var(--border-medium)"
              strokeWidth={stroke}
              strokeDasharray={`${otherLen} ${circumference}`}
              strokeDashoffset={-(passLen + failLen)}
            />
          )}
          {failed > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#EF4444"
              strokeWidth={stroke}
              strokeDasharray={`${failLen} ${circumference}`}
              strokeDashoffset={-passLen}
            />
          )}
          {passed > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={accent}
              strokeWidth={stroke}
              strokeDasharray={`${passLen} ${circumference}`}
              strokeDashoffset={0}
            />
          )}
        </g>
      )}
      <text
        x="50%"
        y="48%"
        textAnchor="middle"
        dominantBaseline="central"
        fill="var(--text-primary)"
        fontSize="16"
        fontWeight="800"
      >
        {passRate}%
      </text>
      <text
        x="50%"
        y="66%"
        textAnchor="middle"
        dominantBaseline="central"
        fill="var(--text-muted)"
        fontSize="9"
        fontWeight="600"
      >
        PASS
      </text>
    </svg>
  );
};

export const BoardExamAnalyticsPage: React.FC = () => {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const adminService = AdminService.getInstance();

  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const loadAnalytics = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await adminService.getExamAnalytics({
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      });
      setData(res);
    } catch (err: any) {
      showToast(err?.message || 'Failed to load exam analytics', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [dateFrom, dateTo]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const cardStyle: React.CSSProperties = {
    background: 'var(--bg-surface)',
    borderRadius: 'var(--radius-lg)',
    border: '1px solid var(--border-subtle)',
    padding: '18px 20px',
  };

  const renderTrendChart = (points: DailyPoint[]) => {
    if (!points || points.length === 0) {
      return (
        <div style={{ padding: '28px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
          No exam activity in this date range.
        </div>
      );
    }

    const width = 760;
    const height = 210;
    const padL = 36;
    const padR = 16;
    const padT = 18;
    const padB = 30;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    const maxY = Math.max(...points.map((p) => p.total), 4);
    const xFor = (i: number) =>
      points.length === 1 ? padL + plotW / 2 : padL + (i / (points.length - 1)) * plotW;
    const yFor = (val: number) => padT + plotH - (val / maxY) * plotH;

    const buildLine = (vals: number[]) =>
      vals.map((v, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(v).toFixed(1)}`).join(' ');

    const buildArea = (vals: number[]) => {
      if (vals.length === 0) return '';
      const line = buildLine(vals);
      return `${line} L ${xFor(vals.length - 1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${xFor(0).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;
    };

    const yTicks = [0, Math.round(maxY / 2), maxY];
    const step = Math.max(1, Math.ceil(points.length / 6));

    return (
      <div style={{ width: '100%', overflowX: 'auto' }}>
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', minWidth: '480px', height: 'auto', display: 'block' }}>
          <defs>
            <linearGradient id="studentAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="publicAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {yTicks.map((tick) => {
            const y = yFor(tick);
            return (
              <g key={tick}>
                <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="var(--border-subtle)" strokeDasharray="3 3" />
                <text x={padL - 8} y={y + 3} textAnchor="end" fill="var(--text-muted)" fontSize="10">
                  {tick}
                </text>
              </g>
            );
          })}

          {points.length > 1 && (
            <>
              <path d={buildArea(points.map((p) => p.student))} fill="url(#studentAreaGrad)" />
              <path d={buildArea(points.map((p) => p.public))} fill="url(#publicAreaGrad)" />
              <path d={buildLine(points.map((p) => p.student))} fill="none" stroke="#3B82F6" strokeWidth="2.2" />
              <path d={buildLine(points.map((p) => p.public))} fill="none" stroke="#0EA5E9" strokeWidth="2.2" />
              <path d={buildLine(points.map((p) => p.passed))} fill="none" stroke="#10B981" strokeWidth="2" strokeDasharray="4 3" />
            </>
          )}

          {points.map((p, i) => {
            const cx = xFor(i);
            const showLabel = i % step === 0 || i === points.length - 1;
            const isHovered = hoveredIdx === i;
            return (
              <g
                key={p.date}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                style={{ cursor: 'pointer' }}
              >
                <rect x={cx - 12} y={padT} width="24" height={plotH} fill="transparent" />
                <circle cx={cx} cy={yFor(p.student)} r={isHovered ? 5 : 3} fill="#3B82F6" />
                <circle cx={cx} cy={yFor(p.public)} r={isHovered ? 5 : 3} fill="#0EA5E9" />
                <circle cx={cx} cy={yFor(p.passed)} r={isHovered ? 4.5 : 2.5} fill="#10B981" />
                {showLabel && (
                  <text x={cx} y={height - 8} textAnchor="middle" fill="var(--text-muted)" fontSize="10">
                    {p.date.slice(5)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginTop: '8px', fontSize: '0.78rem' }}>
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: '#3B82F6' }} />
              Student
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: '#0EA5E9' }} />
              Public
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: '#10B981' }} />
              Passed
            </span>
          </div>
          {hoveredIdx !== null && points[hoveredIdx] && (
            <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
              {points[hoveredIdx].date}: {points[hoveredIdx].total} total • {points[hoveredIdx].student} student • {points[hoveredIdx].public} public • {points[hoveredIdx].passed} passed
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderStageBarChart = (stages: Array<{ label: string; val: number; color: string }>) => {
    const width = 460;
    const height = 185;
    const padL = 24;
    const padR = 12;
    const padT = 22;
    const padB = 34;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const maxVal = Math.max(...stages.map((s) => s.val), 1);
    const slotW = plotW / stages.length;
    const barW = Math.min(36, slotW * 0.56);

    return (
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
        <line x1={padL} y1={padT + plotH} x2={width - padR} y2={padT + plotH} stroke="var(--border-subtle)" />
        {stages.map((s, idx) => {
          const barH = Math.max(s.val > 0 ? 4 : 0, (s.val / maxVal) * plotH);
          const x = padL + idx * slotW + (slotW - barW) / 2;
          const y = padT + plotH - barH;
          return (
            <g key={s.label}>
              <rect x={x} y={y} width={barW} height={barH} rx="4" fill={s.color} opacity={s.val > 0 ? 0.9 : 0.2} />
              <text x={x + barW / 2} y={y - 6} textAnchor="middle" fill="var(--text-primary)" fontSize="11" fontWeight="700">
                {s.val}
              </text>
              <text x={x + barW / 2} y={height - 12} textAnchor="middle" fill="var(--text-secondary)" fontSize="10">
                {s.label}
              </text>
            </g>
          );
        })}
      </svg>
    );
  };

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top Filter Bar */}
      <div
        style={{
          ...cardStyle,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
          {t('dashboard.reviewer.navAnalytics')}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <input
            type="date"
            aria-label="From date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            style={{
              padding: '6px 10px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-primary)',
              fontSize: '0.82rem',
            }}
          />
          <input
            type="date"
            aria-label="To date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            style={{
              padding: '6px 10px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-primary)',
              fontSize: '0.82rem',
            }}
          />
          {(dateFrom || dateTo) && (
            <button
              type="button"
              onClick={() => {
                setDateFrom('');
                setDateTo('');
              }}
              style={{
                padding: '6px 10px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={loadAnalytics}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-primary)',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <RefreshCw size={14} />
            <span>{t('dashboard.reviewer.refresh')}</span>
          </button>
        </div>
      </div>

      {isLoading || !data ? (
        <div style={{ ...cardStyle, padding: '48px', textAlign: 'center' }}>
          <Spinner message="Loading analytics..." />
        </div>
      ) : (
        <>
          {/* Summary Metrics */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px' }}>
            {[
              { label: 'Total Exams', value: data.overall.total, color: '#3B82F6' },
              { label: 'Student Pass Rate', value: `${data.student.pass_rate}%`, color: '#10B981' },
              { label: 'Public Pass Rate', value: `${data.public.pass_rate}%`, color: '#0EA5E9' },
              { label: 'Flagged Rate', value: `${data.student.flagged_rate}%`, color: data.student.flagged_rate > 0 ? '#F59E0B' : '#10B981' },
            ].map((item) => (
              <div key={item.label} style={{ ...cardStyle, borderTop: `3px solid ${item.color}` }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  {item.label}
                </div>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, color: item.color, marginTop: '4px' }}>
                  {item.value}
                </div>
              </div>
            ))}
          </div>

          {/* Daily Exam Trend Chart */}
          <div style={cardStyle}>
            <div style={{ fontSize: '0.94rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '10px' }}>
              Exam Activity Trend
            </div>
            {renderTrendChart(data.daily_trend || [])}
          </div>

          {/* Student vs Public Donut Charts */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '16px' }}>
            {[
              { title: 'Student Exams', m: data.student, accent: '#10B981' },
              { title: 'Public Exams', m: data.public, accent: '#0EA5E9' },
            ].map((section) => (
              <div key={section.title} style={{ ...cardStyle, display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
                <DonutChart
                  passed={section.m.passed}
                  failed={section.m.failed}
                  total={section.m.total}
                  passRate={section.m.pass_rate}
                  accent={section.accent}
                />
                <div style={{ flex: 1, minWidth: '170px' }}>
                  <div style={{ fontSize: '0.94rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '10px' }}>
                    {section.title}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px 14px', fontSize: '0.82rem' }}>
                    <div>
                      <span style={{ color: 'var(--text-secondary)' }}>Attempts: </span>
                      <strong style={{ color: 'var(--text-primary)' }}>{section.m.total}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-secondary)' }}>Avg Score: </span>
                      <strong style={{ color: 'var(--text-primary)' }}>{section.m.avg_score}/20</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-secondary)' }}>Passed: </span>
                      <strong style={{ color: section.accent }}>{section.m.passed}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-secondary)' }}>Failed: </span>
                      <strong style={{ color: '#EF4444' }}>{section.m.failed}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-secondary)' }}>Flagged: </span>
                      <strong style={{ color: section.m.flagged > 0 ? '#F59E0B' : 'var(--text-primary)' }}>{section.m.flagged}</strong>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pipeline Stages Bar Chart & Proctoring Flags Bar Chart */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '16px' }}>
            <div style={cardStyle}>
              <div style={{ fontSize: '0.94rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
                Pipeline Stages
              </div>
              {renderStageBarChart([
                { label: 'Pending', val: data.stage_counts.board_review, color: '#F59E0B' },
                { label: 'Flagged', val: data.stage_counts.flagged, color: '#EF4444' },
                { label: 'Training', val: data.stage_counts.training_review, color: '#3B82F6' },
                { label: 'System', val: data.stage_counts.system_review, color: '#8B5CF6' },
                { label: 'Published', val: data.stage_counts.published, color: '#10B981' },
                { label: 'Rejected', val: data.stage_counts.rejected, color: '#DC2626' },
              ])}
            </div>

            <div style={cardStyle}>
              <div style={{ fontSize: '0.94rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '12px' }}>
                Proctoring Flags
              </div>
              {data.top_violations.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.84rem', padding: '12px 0' }}>
                  No proctoring violations recorded.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {(() => {
                    const maxCount = Math.max(...data.top_violations.map((x) => x.count), 1);
                    return data.top_violations.map((v) => (
                      <div key={v.event_type} style={{ fontSize: '0.82rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                          <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                            {v.event_type.replace(/_/g, ' ')}
                          </span>
                          <strong style={{ color: '#F59E0B' }}>{v.count}</strong>
                        </div>
                        <div style={{ height: '8px', borderRadius: '999px', background: 'var(--bg-surface-elevated)', overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${Math.round((v.count / maxCount) * 100)}%`, background: '#F59E0B', borderRadius: '999px' }} />
                        </div>
                      </div>
                    ));
                  })()}
                </div>
              )}
            </div>
          </div>

          {/* Cohort Breakdown Table */}
          <div style={cardStyle}>
            <div style={{ fontSize: '0.94rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '12px' }}>
              Cohort Performance
            </div>
            {data.cohorts.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                No cohort exam sessions recorded.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                      <th style={{ padding: '8px 10px' }}>Cohort</th>
                      <th style={{ padding: '8px 10px' }}>Exams</th>
                      <th style={{ padding: '8px 10px' }}>Passed</th>
                      <th style={{ padding: '8px 10px' }}>Pass Rate</th>
                      <th style={{ padding: '8px 10px' }}>Avg Score</th>
                      <th style={{ padding: '8px 10px' }}>Flagged</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.cohorts.map((c) => {
                      const rateColor = c.pass_rate >= 70 ? '#10B981' : c.pass_rate >= 50 ? '#F59E0B' : '#EF4444';
                      return (
                        <tr key={c.cohort_id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                          <td style={{ padding: '9px 10px', fontWeight: 600, color: 'var(--text-primary)' }}>{c.cohort_name}</td>
                          <td style={{ padding: '9px 10px', color: 'var(--text-secondary)' }}>{c.total}</td>
                          <td style={{ padding: '9px 10px', color: '#10B981', fontWeight: 600 }}>{c.passed}</td>
                          <td style={{ padding: '9px 10px', minWidth: '140px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <div style={{ flex: 1, height: '6px', borderRadius: '999px', background: 'var(--bg-surface-elevated)', overflow: 'hidden' }}>
                                <div style={{ height: '100%', width: `${Math.min(100, c.pass_rate)}%`, background: rateColor, borderRadius: '999px' }} />
                              </div>
                              <span style={{ color: rateColor, fontWeight: 700, minWidth: '42px' }}>{c.pass_rate}%</span>
                            </div>
                          </td>
                          <td style={{ padding: '9px 10px', color: 'var(--text-secondary)' }}>{c.avg_score}/20</td>
                          <td style={{ padding: '9px 10px', color: c.flagged > 0 ? '#F59E0B' : 'var(--text-secondary)', fontWeight: c.flagged > 0 ? 600 : 400 }}>{c.flagged}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default BoardExamAnalyticsPage;
