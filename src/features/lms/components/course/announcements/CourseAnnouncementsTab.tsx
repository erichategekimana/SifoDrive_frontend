import React, { useEffect } from 'react';
import { Plus, Bell, Loader2, Trash2, Edit3, Pin } from 'lucide-react';
import type { SupportAnnouncementDTO } from '../../../../../core/services/SupportTicketService';
import { useTranslation } from '../../../../../context/I18nContext';

interface CourseAnnouncementsTabProps {
  isTutor: boolean;
  loadingAnnouncements: boolean;
  announcements: SupportAnnouncementDTO[];
  highlightAnnouncementId?: string | null;
  onOpenPostModal: () => void;
  onEditAnnouncement: (ann: SupportAnnouncementDTO) => void;
  onTogglePinAnnouncement: (ann: SupportAnnouncementDTO) => void;
  onDeleteAnnouncement: (annId: string) => void;
}

export const CourseAnnouncementsTab: React.FC<CourseAnnouncementsTabProps> = ({
  isTutor,
  loadingAnnouncements,
  announcements,
  highlightAnnouncementId,
  onOpenPostModal,
  onEditAnnouncement,
  onTogglePinAnnouncement,
  onDeleteAnnouncement,
}) => {
  const { t } = useTranslation();

  useEffect(() => {
    if (!highlightAnnouncementId || loadingAnnouncements) return;
    const el = document.getElementById(`course-announcement-${highlightAnnouncementId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightAnnouncementId, loadingAnnouncements, announcements]);

  const getTargetLabel = (ann: SupportAnnouncementDTO): string => {
    if (ann.target_type === 'SINGLE_COHORT') {
      return ann.cohort_name || t('broadcast.targetSingleCohort');
    }
    if (ann.target_type === 'ALL_ASSIGNED_COHORTS') {
      return t('broadcast.targetAssignedCohorts');
    }
    if (ann.target_type === 'COURSE_WIDE') {
      return t('broadcast.targetCourseWide');
    }
    return t('broadcast.targetPlatformWide');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
            {t('studentPortal.announcements.title')}
          </h2>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: '3px 0 0 0' }}>
            {t('studentPortal.announcements.subtitle')}
          </p>
        </div>

        {isTutor && (
          <button
            onClick={onOpenPostModal}
            className="canvas-btn canvas-btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem' }}
          >
            <Plus size={15} />
            <span>{t('studentPortal.announcements.postBtn')}</span>
          </button>
        )}
      </div>

      {loadingAnnouncements ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '40px 0', color: 'var(--text-muted)', gap: '8px', alignItems: 'center' }}>
          <Loader2 size={20} className="animate-spin" />
          <span style={{ fontSize: '0.86rem' }}>{t('studentPortal.announcements.loading')}</span>
        </div>
      ) : announcements.length === 0 ? (
        <div
          className="canvas-card"
          style={{
            padding: '44px 24px',
            textAlign: 'center',
            backgroundColor: 'var(--bg-surface)',
            border: '1px dashed var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
          }}
        >
          <Bell size={36} color="var(--text-muted)" style={{ margin: '0 auto 12px auto' }} />
          <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
            {t('studentPortal.announcements.emptyTitle')}
          </h3>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', maxWidth: '420px', margin: '6px auto 0 auto', lineHeight: 1.5 }}>
            {t('studentPortal.announcements.emptyDesc')}
          </p>
          {isTutor && (
            <button
              onClick={onOpenPostModal}
              className="canvas-btn canvas-btn-primary"
              style={{ marginTop: '16px', display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem' }}
            >
              <Plus size={14} />
              <span>{t('studentPortal.announcements.postBtn')}</span>
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {announcements.map((ann) => {
            const isHighlighted = highlightAnnouncementId === ann.id;
            const canEdit = Boolean(ann.can_edit);
            const canDelete = Boolean(ann.can_delete);

            return (
              <div
                id={`course-announcement-${ann.id}`}
                key={ann.id}
                className="canvas-card"
                style={{
                  padding: '18px 22px',
                  backgroundColor: 'var(--bg-surface)',
                  border: `1px solid ${isHighlighted ? 'var(--primary)' : 'var(--border-subtle)'}`,
                  borderLeft: ann.is_pinned ? '4px solid var(--primary)' : '1px solid var(--border-subtle)',
                  boxShadow: isHighlighted ? '0 0 0 2px rgba(0, 85, 165, 0.12)' : 'none',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <h4 style={{ fontSize: '1.02rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                      {ann.title}
                    </h4>

                    {ann.is_pinned && (
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          color: '#92400E',
                          backgroundColor: '#FEF3C7',
                          border: '1px solid #FDE68A',
                          padding: '2px 7px',
                          borderRadius: '4px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                        }}
                      >
                        <Pin size={10} />
                        <span>{t('broadcast.pinnedBadge')}</span>
                      </span>
                    )}

                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        color: 'var(--text-secondary)',
                        backgroundColor: 'var(--bg-surface-elevated)',
                        border: '1px solid var(--border-subtle)',
                        padding: '2px 8px',
                        borderRadius: '4px',
                      }}
                    >
                      {getTargetLabel(ann)}
                    </span>
                  </div>

                  <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                    {ann.date || (ann.created_at ? new Date(ann.created_at).toLocaleDateString() : '')}
                  </span>
                </div>

                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 12px 0', whiteSpace: 'pre-wrap' }}>
                  {ann.content}
                </p>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', borderTop: '1px solid var(--border-subtle)', paddingTop: '10px' }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {t('studentPortal.announcements.postedBy')}{' '}
                    <strong style={{ color: 'var(--text-primary)' }}>{ann.author_name || ann.author}</strong>
                  </div>

                  {(canEdit || canDelete) && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => onTogglePinAnnouncement(ann)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--text-secondary)',
                            fontSize: '0.76rem',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '2px 6px',
                            borderRadius: '4px',
                          }}
                        >
                          <Pin size={13} />
                          <span>{ann.is_pinned ? t('broadcast.unpinAction') : t('broadcast.pinAction')}</span>
                        </button>
                      )}

                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => onEditAnnouncement(ann)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--primary)',
                            fontSize: '0.76rem',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '2px 6px',
                            borderRadius: '4px',
                          }}
                        >
                          <Edit3 size={13} />
                          <span>{t('common.edit')}</span>
                        </button>
                      )}

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => onDeleteAnnouncement(ann.id)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#DC2626',
                            fontSize: '0.76rem',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '2px 6px',
                            borderRadius: '4px',
                          }}
                        >
                          <Trash2 size={13} />
                          <span>{t('common.delete')}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CourseAnnouncementsTab;
