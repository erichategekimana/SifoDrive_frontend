import React from 'react';
import { useTranslation } from '../../../context/I18nContext';

interface BroadcastKpiRibbonProps {
  totalCount: number;
  platformCount: number;
  targetedCount: number;
  pinnedCount: number;
}

export const BroadcastKpiRibbon: React.FC<BroadcastKpiRibbonProps> = ({
  totalCount,
  platformCount,
  targetedCount,
  pinnedCount,
}) => {
  const { t } = useTranslation();

  const items = [
    { label: t('broadcast.kpiTotal'), value: totalCount },
    { label: t('broadcast.kpiPlatformWide'), value: platformCount },
    { label: t('broadcast.kpiTargeted'), value: targetedCount },
    { label: t('broadcast.kpiPinned'), value: pinnedCount },
  ];

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
        gap: '12px',
      }}
    >
      {items.map((item) => (
        <div
          key={item.label}
          style={{
            padding: '14px 18px',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-lg)',
          }}
        >
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
            {item.label}
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '4px' }}>
            {item.value}
          </div>
        </div>
      ))}
    </div>
  );
};
