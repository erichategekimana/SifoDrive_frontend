import React from 'react';

export const CHART_COLORS = [
  '#0284c7', // sky
  '#10b981', // emerald
  '#f59e0b', // amber
  '#8b5cf6', // violet
  '#f43f5e', // rose
  '#14b8a6', // teal
  '#6366f1', // indigo
  '#ec4899', // pink
];

export const SEMANTIC_COLORS = {
  blue: '#0284c7',
  emerald: '#10b981',
  amber: '#f59e0b',
  rose: '#f43f5e',
  violet: '#8b5cf6',
  teal: '#14b8a6',
  slate: '#64748b',
};

interface SectionCardProps {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}

export const SectionCard: React.FC<SectionCardProps> = ({ title, subtitle, right, children }) => (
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
      minWidth: 0,
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
      <div>
        <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 700, color: 'var(--text-primary)' }}>
          {title}
        </h3>
        {subtitle && (
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '2px' }}>
            {subtitle}
          </div>
        )}
      </div>
      {right}
    </div>
    {children}
  </div>
);

interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  delta?: number | null;
  icon?: React.ReactNode;
  accent?: string;
}

export const StatCard: React.FC<StatCardProps> = ({ label, value, sub, delta, icon }) => (
  <div
    className="glass-panel"
    style={{
      padding: '16px 18px',
      borderRadius: '14px',
      border: '1px solid var(--border-subtle)',
      background: 'var(--bg-surface)',
      display: 'flex',
      flexDirection: 'column',
      gap: '6px',
      minWidth: 0,
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
      <span style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
        {label}
      </span>
      {icon && (
        <span style={{ color: 'var(--text-muted)', display: 'flex' }}>
          {icon}
        </span>
      )}
    </div>
    <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.2 }}>
      {value}
    </div>
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
      {typeof delta === 'number' && (
        <span
          style={{
            fontWeight: 700,
            color: delta >= 0 ? SEMANTIC_COLORS.emerald : SEMANTIC_COLORS.rose,
          }}
        >
          {delta >= 0 ? `+${delta}%` : `${delta}%`}
        </span>
      )}
      {sub && <span>{sub}</span>}
    </div>
  </div>
);

export interface BarItem {
  label: string;
  value: number;
  displayValue?: string;
  meta?: string;
  color?: string;
}

export const BarList: React.FC<{
  items: BarItem[];
  showShare?: boolean;
  emptyText?: string;
}> = ({
  items,
  showShare = true,
  emptyText = 'No data in selected period.',
}) => {
  if (!items || items.length === 0) {
    return (
      <div style={{ padding: '20px 0', textAlign: 'center', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
        {emptyText}
      </div>
    );
  }
  const maxVal = Math.max(1, ...items.map((i) => i.value));
  const totalVal = items.reduce((sum, i) => sum + (i.value > 0 ? i.value : 0), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '11px' }}>
      {items.map((item, idx) => {
        const barColor = item.color || CHART_COLORS[idx % CHART_COLORS.length];
        const pctWidth = Math.max(0, Math.min(100, (item.value / maxVal) * 100));
        const sharePct = totalVal > 0 ? Math.round((item.value / totalVal) * 1000) / 10 : 0;
        return (
          <div key={item.label} style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '10px', fontSize: '0.82rem' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', color: 'var(--text-primary)', fontWeight: 600, minWidth: 0 }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: barColor, flexShrink: 0 }} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.label}</span>
              </span>
              <span style={{ color: 'var(--text-secondary)', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', fontSize: '0.76rem', whiteSpace: 'nowrap' }}>
                <strong style={{ color: 'var(--text-primary)' }}>{item.displayValue ?? item.value.toLocaleString()}</strong>
                {item.meta ? ` • ${item.meta}` : showShare && totalVal > 0 ? ` (${sharePct}%)` : ''}
              </span>
            </div>
            <div
              style={{
                width: '100%',
                height: '7px',
                borderRadius: '999px',
                background: 'var(--bg-surface-elevated)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${pctWidth}%`,
                  height: '100%',
                  borderRadius: '999px',
                  background: barColor,
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export interface DonutSegment {
  label: string;
  value: number;
  displayValue?: string;
  color?: string;
}

export const DonutChart: React.FC<{
  segments: DonutSegment[];
  centerLabel: string;
  centerValue: string;
  emptyText?: string;
}> = ({
  segments,
  centerLabel,
  centerValue,
  emptyText = 'No data in selected period.',
}) => {
  const nonZero = segments.filter((s) => s.value > 0);
  const total = nonZero.reduce((sum, s) => sum + s.value, 0);

  if (total === 0) {
    return (
      <div style={{ padding: '28px 12px', textAlign: 'center', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
        {emptyText}
      </div>
    );
  }

  const size = 148;
  const stroke = 20;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
      <div style={{ position: 'relative', width: `${size}px`, height: `${size}px`, flexShrink: 0 }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--bg-surface-elevated)"
            strokeWidth={stroke}
          />
          {nonZero.map((seg, idx) => {
            const color = seg.color || CHART_COLORS[idx % CHART_COLORS.length];
            const frac = seg.value / total;
            const dash = frac * circumference;
            const offset = -cumulativeOffset;
            cumulativeOffset += dash;
            return (
              <circle
                key={seg.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={color}
                strokeWidth={stroke}
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={offset}
              />
            );
          })}
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: '12px',
          }}
        >
          <span style={{ fontSize: '0.66rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
            {centerLabel}
          </span>
          <span style={{ fontSize: '0.96rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '2px', lineHeight: 1.15 }}>
            {centerValue}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: '1 1 160px', minWidth: 0 }}>
        {segments.map((seg, idx) => {
          const color = seg.color || CHART_COLORS[idx % CHART_COLORS.length];
          const pct = total > 0 ? Math.round((seg.value / total) * 1000) / 10 : 0;
          return (
            <div
              key={seg.label}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                fontSize: '0.8rem',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', color: 'var(--text-primary)', fontWeight: 600, minWidth: 0 }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: color, flexShrink: 0 }} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{seg.label}</span>
              </span>
              <span style={{ color: 'var(--text-secondary)', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
                <strong style={{ color: 'var(--text-primary)' }}>{seg.displayValue ?? seg.value.toLocaleString()}</strong> ({pct}%)
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export interface TrendPoint {
  label: string;
  value: number;
  secondaryValue?: number;
}

export const TrendChart: React.FC<{
  points: TrendPoint[];
  formatValue?: (v: number) => string;
  primaryLabel?: string;
  secondaryLabel?: string;
  primaryColor?: string;
  secondaryColor?: string;
  emptyText?: string;
}> = ({
  points,
  formatValue = (v) => v.toLocaleString(),
  primaryLabel,
  secondaryLabel,
  primaryColor = SEMANTIC_COLORS.blue,
  secondaryColor = SEMANTIC_COLORS.emerald,
  emptyText = 'No activity in selected period.',
}) => {
  if (!points || points.length === 0) {
    return (
      <div style={{ padding: '44px 12px', textAlign: 'center', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
        {emptyText}
      </div>
    );
  }

  const hasSecondary = points.some((p) => typeof p.secondaryValue === 'number');
  const maxVal = Math.max(
    1,
    ...points.map((p) => Math.max(p.value, p.secondaryValue || 0))
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {(primaryLabel || (hasSecondary && secondaryLabel)) && (
        <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
          {primaryLabel && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: primaryColor }} />
              <span>{primaryLabel}</span>
            </span>
          )}
          {hasSecondary && secondaryLabel && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: secondaryColor }} />
              <span>{secondaryLabel}</span>
            </span>
          )}
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${points.length}, minmax(42px, 1fr))`,
          gap: '10px',
          alignItems: 'end',
          height: '190px',
          paddingTop: '20px',
          overflowX: 'auto',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        {points.map((pt, idx) => {
          const h1 = Math.max(4, Math.round((pt.value / maxVal) * 100));
          const h2 = hasSecondary ? Math.max(4, Math.round(((pt.secondaryValue || 0) / maxVal) * 100)) : 0;
          const barColor = hasSecondary ? primaryColor : CHART_COLORS[idx % CHART_COLORS.length];
          return (
            <div
              key={`${pt.label}-${idx}`}
              title={
                hasSecondary
                  ? `${pt.label}\n${primaryLabel || 'Total'}: ${formatValue(pt.value)}\n${secondaryLabel || 'Secondary'}: ${formatValue(pt.secondaryValue || 0)}`
                  : `${pt.label}: ${formatValue(pt.value)}`
              }
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'flex-end',
                height: '100%',
                gap: '4px',
              }}
            >
              <span
                style={{
                  fontSize: '0.66rem',
                  color: 'var(--text-primary)',
                  fontWeight: 600,
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                  whiteSpace: 'nowrap',
                }}
              >
                {pt.value > 0
                  ? pt.value >= 1000
                    ? `${(pt.value / 1000).toFixed(pt.value >= 10000 ? 0 : 1)}k`
                    : pt.value
                  : '0'}
              </span>
              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: '3px', width: '100%', height: '100%' }}>
                <div
                  style={{
                    width: hasSecondary ? '42%' : '72%',
                    maxWidth: hasSecondary ? '24px' : '40px',
                    height: `${h1}%`,
                    minHeight: '4px',
                    background: barColor,
                    borderRadius: '5px 5px 0 0',
                    opacity: pt.value > 0 ? 0.95 : 0.2,
                  }}
                />
                {hasSecondary && (
                  <div
                    style={{
                      width: '42%',
                      maxWidth: '24px',
                      height: `${h2}%`,
                      minHeight: '4px',
                      background: secondaryColor,
                      borderRadius: '5px 5px 0 0',
                      opacity: (pt.secondaryValue || 0) > 0 ? 0.95 : 0.2,
                    }}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${points.length}, minmax(42px, 1fr))`,
          gap: '10px',
          overflowX: 'auto',
        }}
      >
        {points.map((pt, idx) => (
          <span
            key={`lbl-${pt.label}-${idx}`}
            style={{
              fontSize: '0.68rem',
              color: 'var(--text-muted)',
              textAlign: 'center',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {pt.label}
          </span>
        ))}
      </div>
    </div>
  );
};
