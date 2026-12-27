import React from 'react';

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
      {icon && <span style={{ color: 'var(--text-muted)', display: 'flex' }}>{icon}</span>}
    </div>
    <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.2 }}>
      {value}
    </div>
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
      {typeof delta === 'number' && (
        <span
          style={{
            fontWeight: 700,
            color: delta >= 0 ? 'var(--success, #10b981)' : 'var(--danger, #ef4444)',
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
}

export const BarList: React.FC<{ items: BarItem[]; emptyText?: string }> = ({
  items,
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {items.map((item) => {
        const pct = Math.max(0, Math.min(100, (item.value / maxVal) * 100));
        return (
          <div key={item.label} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '10px', fontSize: '0.82rem' }}>
              <span style={{ color: 'var(--text-primary)', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {item.label}
              </span>
              <span style={{ color: 'var(--text-secondary)', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                {item.displayValue ?? item.value.toLocaleString()}
                {item.meta ? ` • ${item.meta}` : ''}
              </span>
            </div>
            <div
              style={{
                width: '100%',
                height: '6px',
                borderRadius: '999px',
                background: 'var(--bg-surface-elevated)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${pct}%`,
                  height: '100%',
                  borderRadius: '999px',
                  background: '#0284c7',
                  transition: 'width 0.25s ease',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export interface TrendPoint {
  label: string;
  value: number;
}

export const TrendChart: React.FC<{
  points: TrendPoint[];
  formatValue?: (v: number) => string;
  emptyText?: string;
}> = ({ points, formatValue = (v) => v.toLocaleString(), emptyText = 'No activity in selected period.' }) => {
  if (!points || points.length === 0) {
    return (
      <div style={{ padding: '44px 12px', textAlign: 'center', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
        {emptyText}
      </div>
    );
  }

  const maxVal = Math.max(1, ...points.map((p) => p.value));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${points.length}, minmax(28px, 1fr))`,
          gap: '8px',
          alignItems: 'end',
          height: '180px',
          paddingTop: '18px',
          overflowX: 'auto',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        {points.map((pt, idx) => {
          const heightPct = Math.max(4, Math.round((pt.value / maxVal) * 100));
          return (
            <div
              key={`${pt.label}-${idx}`}
              title={`${pt.label}: ${formatValue(pt.value)}`}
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
                  color: 'var(--text-muted)',
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                  whiteSpace: 'nowrap',
                }}
              >
                {pt.value > 0 ? (pt.value >= 1000 ? `${(pt.value / 1000).toFixed(pt.value >= 10000 ? 0 : 1)}k` : pt.value) : ''}
              </span>
              <div
                style={{
                  width: '100%',
                  maxWidth: '42px',
                  height: `${heightPct}%`,
                  minHeight: '4px',
                  background: '#0284c7',
                  borderRadius: '6px 6px 0 0',
                  opacity: pt.value > 0 ? 0.92 : 0.25,
                }}
              />
            </div>
          );
        })}
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${points.length}, minmax(28px, 1fr))`,
          gap: '8px',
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
