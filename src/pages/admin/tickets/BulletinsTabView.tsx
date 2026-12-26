import React from 'react';
import { Megaphone, Radio, Trash2 } from 'lucide-react';
import type { SupportAnnouncementDTO } from '../../../core/services/SupportTicketService';
import { getAnnouncementCategoryBadge } from './TicketBadges';
import { useTranslation } from '../../../context/I18nContext';

interface BulletinsTabViewProps {
  announcements: SupportAnnouncementDTO[];
  onOpenBroadcastStudio: () => void;
  onDeleteAnnouncement: (id: string) => void;
}

export const BulletinsTabView: React.FC<BulletinsTabViewProps> = ({
  announcements,
  onOpenBroadcastStudio,
  onDeleteAnnouncement,
}) => {
  const { t } = useTranslation();

  const getTargetLabel = (ann: SupportAnnouncementDTO) => {
    if (ann.target_type === 'SINGLE_COHORT') {
      return ann.cohort_name || t('broadcast.targetSingleCohort');
    }
    if (ann.target_type === 'ALL_ASSIGNED_COHORTS') {
      return ann.cohort_names && ann.cohort_names.length > 0
        ? ann.cohort_names.join(', ')
        : t('broadcast.targetAssignedCohorts');
    }
    if (ann.target_type === 'COURSE_WIDE') {
      return ann.course_title || ann.course_name || t('broadcast.targetCourseWide');
    }
    return t('broadcast.targetPlatformWide');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div
        className="glass-panel"
        style={{
          padding: '16px 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Megaphone size={18} color="var(--primary)" />
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
            {t('broadcast.activeFeedHeading')}
          </h3>
        </div>

        <button
          onClick={onOpenBroadcastStudio}
          className="btn btn-primary btn-sm"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Radio size={15} />
          <span>{t('broadcast.openStudio')}</span>
        </button>
      </div>

      {announcements.length === 0 ? (
        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
          {t('broadcast.emptyFeed')}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
          {announcements.map((ann) => (
            <div
              key={ann.id}
              className="glass-panel"
              style={{
                padding: '18px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                borderLeft: ann.is_pinned ? '3px solid var(--primary)' : '1px solid var(--border-subtle)',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    {getAnnouncementCategoryBadge(ann.category)}
                    {ann.is_pinned && (
                      <span style={{ fontSize: '0.65rem', fontWeight: 700, backgroundColor: '#FEF3C7', color: '#B45309', padding: '1px 6px', borderRadius: '3px' }}>
                        {t('broadcast.pinnedBadge')}
                      </span>
                    )}
                    <span style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', padding: '1px 6px', borderRadius: '3px', backgroundColor: 'var(--bg-surface-elevated)' }}>
                      {getTargetLabel(ann)}
                    </span>
                  </div>

                  {ann.can_delete !== false && (
                    <button
                      onClick={() => onDeleteAnnouncement(ann.id)}
                      className="btn btn-sm"
                      style={{ padding: '4px 8px', color: '#DC2626', backgroundColor: 'transparent', border: 'none', cursor: 'pointer' }}
                      title={t('broadcast.deleteAction')}
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>

                <h4 style={{ fontSize: '0.96rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
                  {ann.title}
                </h4>

                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0, whiteSpace: 'pre-line' }}>
                  {ann.content}
                </p>
              </div>

              <div style={{ marginTop: '14px', paddingTop: '10px', borderTop: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                <span>{ann.author_name || ann.author}</span>
                <span>{ann.date || (ann.created_at ? new Date(ann.created_at).toLocaleDateString() : '')}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
