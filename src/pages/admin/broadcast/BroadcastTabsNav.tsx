import React from 'react';
import { Radio, Layers } from 'lucide-react';
import { useTranslation } from '../../../context/I18nContext';

interface BroadcastTabsNavProps {
  studioTab: 'composer' | 'manage';
  onTabChange: (tab: 'composer' | 'manage') => void;
  announcementsCount: number;
  isEditing?: boolean;
}

export const BroadcastTabsNav: React.FC<BroadcastTabsNavProps> = ({
  studioTab,
  onTabChange,
  announcementsCount,
  isEditing,
}) => {
  const { t } = useTranslation();

  return (
    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '6px' }}>
      <button
        onClick={() => onTabChange('composer')}
        style={{
          padding: '8px 16px',
          fontSize: '0.84rem',
          fontWeight: 600,
          borderRadius: 'var(--radius-md)',
          border: 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          backgroundColor: studioTab === 'composer' ? 'var(--primary)' : 'transparent',
          color: studioTab === 'composer' ? '#FFFFFF' : 'var(--text-secondary)',
        }}
      >
        <Radio size={15} />
        <span>{isEditing ? t('broadcast.tabEdit') : t('broadcast.tabCompose')}</span>
      </button>

      <button
        onClick={() => onTabChange('manage')}
        style={{
          padding: '8px 16px',
          fontSize: '0.84rem',
          fontWeight: 600,
          borderRadius: 'var(--radius-md)',
          border: 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          backgroundColor: studioTab === 'manage' ? 'var(--primary)' : 'transparent',
          color: studioTab === 'manage' ? '#FFFFFF' : 'var(--text-secondary)',
        }}
      >
        <Layers size={15} />
        <span>{t('broadcast.tabManage', { count: announcementsCount })}</span>
      </button>
    </div>
  );
};
