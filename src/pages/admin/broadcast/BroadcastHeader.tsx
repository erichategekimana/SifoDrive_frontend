import React from 'react';
import { ArrowLeft, RefreshCw, Eye, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '../../../context/I18nContext';

interface BroadcastHeaderProps {
  onBackToTickets: () => void;
  onRefresh: () => void;
  isLoading: boolean;
}

export const BroadcastHeader: React.FC<BroadcastHeaderProps> = ({
  onBackToTickets,
  onRefresh,
  isLoading,
}) => {
  const { t } = useTranslation();

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '14px',
        borderBottom: '1px solid var(--border-subtle)',
        paddingBottom: '16px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
        <button
          onClick={onBackToTickets}
          className="btn btn-secondary btn-sm"
          style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px' }}
        >
          <ArrowLeft size={15} />
          <span>{t('broadcast.ticketsDesk')}</span>
        </button>

        <h1 style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.01em' }}>
          {t('broadcast.title')}
        </h1>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="btn btn-secondary btn-sm"
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <RefreshCw size={14} className={isLoading ? 'spin' : ''} />
          <span>{t('broadcast.syncFeeds')}</span>
        </button>

        <Link
          to="/announcements"
          className="btn btn-secondary btn-sm"
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <Eye size={14} />
          <span>{t('broadcast.viewPublicFeed')}</span>
          <ExternalLink size={12} />
        </Link>
      </div>
    </div>
  );
};
