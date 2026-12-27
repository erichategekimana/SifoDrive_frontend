import React from 'react';
import { TrendingUp, RefreshCw, Download } from 'lucide-react';
import type { AnalyticsMeta, AnalyticsTimeframe } from '../types';

interface AnalyticsHeaderProps {
  timeframe: AnalyticsTimeframe;
  onTimeframeChange: (tf: AnalyticsTimeframe) => void;
  year: number;
  onYearChange: (y: number) => void;
  customStart: string;
  onCustomStartChange: (v: string) => void;
  customEnd: string;
  onCustomEndChange: (v: string) => void;
  meta?: AnalyticsMeta;
  isRefreshing: boolean;
  onRefresh: () => void;
  onExportJson: () => void;
  onExportCsv: () => void;
}

const PRESETS: Array<{ key: AnalyticsTimeframe; label: string }> = [
  { key: '7d', label: '7D' },
  { key: '30d', label: '30D' },
  { key: '90d', label: '90D' },
  { key: '1y', label: '1Y' },
  { key: 'all', label: 'ALL' },
];

const QUARTERS: Array<{ key: AnalyticsTimeframe; label: string }> = [
  { key: 'q1', label: 'Q1' },
  { key: 'q2', label: 'Q2' },
  { key: 'q3', label: 'Q3' },
  { key: 'q4', label: 'Q4' },
];

export const AnalyticsHeader: React.FC<AnalyticsHeaderProps> = ({
  timeframe,
  onTimeframeChange,
  year,
  onYearChange,
  customStart,
  onCustomStartChange,
  customEnd,
  onCustomEndChange,
  meta,
  isRefreshing,
  onRefresh,
  onExportJson,
  onExportCsv,
}) => {
  const isQuarter = ['q1', 'q2', 'q3', 'q4'].includes(timeframe);
  const currentYear = new Date().getFullYear();
  const years = [currentYear, currentYear - 1, currentYear - 2];

  const windowSummary = meta
    ? `${meta.label}${meta.start ? ` • ${meta.start.slice(0, 10)} → ${meta.end.slice(0, 10)}` : ''} • ${meta.query_time_ms}ms`
    : 'Loading...';

  return (
    <div
      className="glass-panel"
      style={{
        padding: '18px 20px',
        borderRadius: '14px',
        border: '1px solid var(--border-subtle)',
        background: 'var(--bg-surface)',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-primary)',
            }}
          >
            <TrendingUp size={18} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)' }}>
              Analytics
            </h1>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              {windowSummary}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onRefresh}
            disabled={isRefreshing}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onExportCsv}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Download size={14} />
            <span>CSV</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onExportJson}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Download size={14} />
            <span>JSON</span>
          </button>
        </div>
      </div>

      {/* Period Controls: Presets, Quarters, Custom Range */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', paddingTop: '10px', borderTop: '1px solid var(--border-subtle)' }}>
        <div style={{ display: 'inline-flex', gap: '4px', padding: '3px', borderRadius: '8px', background: 'var(--bg-surface-elevated)', border: '1px solid var(--border-subtle)' }}>
          {PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => onTimeframeChange(p.key)}
              style={{
                padding: '5px 10px',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.75rem',
                fontWeight: timeframe === p.key ? 700 : 500,
                background: timeframe === p.key ? '#0284c7' : 'transparent',
                color: timeframe === p.key ? '#ffffff' : 'var(--text-secondary)',
              }}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'inline-flex', gap: '4px', padding: '3px', borderRadius: '8px', background: 'var(--bg-surface-elevated)', border: '1px solid var(--border-subtle)' }}>
          {QUARTERS.map((q) => (
            <button
              key={q.key}
              type="button"
              onClick={() => onTimeframeChange(q.key)}
              style={{
                padding: '5px 10px',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.75rem',
                fontWeight: timeframe === q.key ? 700 : 500,
                background: timeframe === q.key ? '#0284c7' : 'transparent',
                color: timeframe === q.key ? '#ffffff' : 'var(--text-secondary)',
              }}
            >
              {q.label}
            </button>
          ))}
          {isQuarter && (
            <select
              value={year}
              onChange={(e) => onYearChange(Number(e.target.value))}
              style={{
                padding: '4px 8px',
                borderRadius: '6px',
                border: '1px solid var(--border-subtle)',
                background: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                fontSize: '0.75rem',
              }}
            >
              {years.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          )}
        </div>

        <button
          type="button"
          onClick={() => onTimeframeChange('custom')}
          style={{
            padding: '6px 10px',
            borderRadius: '8px',
            border: '1px solid var(--border-subtle)',
            cursor: 'pointer',
            fontSize: '0.75rem',
            fontWeight: timeframe === 'custom' ? 700 : 500,
            background: timeframe === 'custom' ? '#0284c7' : 'var(--bg-surface-elevated)',
            color: timeframe === 'custom' ? '#ffffff' : 'var(--text-secondary)',
          }}
        >
          Custom
        </button>

        {timeframe === 'custom' && (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <input
              type="date"
              value={customStart}
              onChange={(e) => onCustomStartChange(e.target.value)}
              style={{
                padding: '5px 8px',
                borderRadius: '6px',
                border: '1px solid var(--border-subtle)',
                background: 'var(--bg-surface-elevated)',
                color: 'var(--text-primary)',
                fontSize: '0.76rem',
              }}
            />
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>→</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => onCustomEndChange(e.target.value)}
              style={{
                padding: '5px 8px',
                borderRadius: '6px',
                border: '1px solid var(--border-subtle)',
                background: 'var(--bg-surface-elevated)',
                color: 'var(--text-primary)',
                fontSize: '0.76rem',
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
};
