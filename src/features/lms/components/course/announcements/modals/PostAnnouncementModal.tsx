import React from 'react';
import { createPortal } from 'react-dom';
import { Loader2, Pin } from 'lucide-react';
import type { CohortSelectorItem } from '../../../../../../core/services/TutorLmsService';
import { useTranslation } from '../../../../../../context/I18nContext';

export type CourseAnnouncementTargetType = 'SINGLE_COHORT' | 'ALL_ASSIGNED_COHORTS' | 'COURSE_WIDE';

interface PostAnnouncementModalProps {
  isOpen: boolean;
  isEditing?: boolean;
  isAdmin?: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  submitting: boolean;
  announcementTitle: string;
  setAnnouncementTitle: (val: string) => void;
  announcementContent: string;
  setAnnouncementContent: (val: string) => void;
  announcementTargetType: CourseAnnouncementTargetType;
  setAnnouncementTargetType: (val: CourseAnnouncementTargetType) => void;
  announcementCohortId: string;
  setAnnouncementCohortId: (val: string) => void;
  announcementIsPinned: boolean;
  setAnnouncementIsPinned: (val: boolean) => void;
  activeCohortId: string | null;
  tutorCohorts: CohortSelectorItem[];
}

export const PostAnnouncementModal: React.FC<PostAnnouncementModalProps> = ({
  isOpen,
  isEditing = false,
  isAdmin = false,
  onClose,
  onSubmit,
  submitting,
  announcementTitle,
  setAnnouncementTitle,
  announcementContent,
  setAnnouncementContent,
  announcementTargetType,
  setAnnouncementTargetType,
  announcementCohortId,
  setAnnouncementCohortId,
  announcementIsPinned,
  setAnnouncementIsPinned,
  activeCohortId,
  tutorCohorts,
}) => {
  const { t } = useTranslation();
  if (!isOpen) return null;

  const noAssignedCohortsForTutor = !isAdmin && tutorCohorts.length === 0;

  return createPortal(
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      onClick={() => !submitting && onClose()}
    >
      <div
        className="canvas-card"
        style={{
          maxWidth: '540px',
          width: '100%',
          maxHeight: '88vh',
          overflowY: 'auto',
          padding: 'clamp(16px, 4vw, 26px)',
          backgroundColor: 'var(--bg-surface)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.15)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
            {isEditing
              ? t('broadcast.editingHeading')
              : t('dashboard.tutor.studio.modals.postAnnouncementTitle')}
          </h3>
          <button
            type="button"
            onClick={() => !submitting && onClose()}
            disabled={submitting}
            style={{ background: 'none', border: 'none', fontSize: '1.15rem', cursor: 'pointer', color: 'var(--text-muted)' }}
          >
            ✕
          </button>
        </div>

        <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
              {t('dashboard.tutor.studio.modals.announcementTitleLabel')} *
            </label>
            <input
              type="text"
              required
              placeholder={t('dashboard.tutor.studio.modals.announcementTitlePlaceholder')}
              value={announcementTitle}
              onChange={(e) => setAnnouncementTitle(e.target.value)}
              disabled={submitting}
              style={{
                width: '100%',
                padding: '9px 12px',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.86rem',
                backgroundColor: 'var(--bg-base)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              {t('dashboard.tutor.studio.modals.audienceLabel')} *
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px' }}>
              {isAdmin && (
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '9px 10px',
                    borderRadius: 'var(--radius-md)',
                    border: announcementTargetType === 'COURSE_WIDE' ? '1.5px solid var(--primary)' : '1px solid var(--border-subtle)',
                    backgroundColor: announcementTargetType === 'COURSE_WIDE' ? 'rgba(0, 85, 165, 0.08)' : 'var(--bg-base)',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="radio"
                    name="announcementTarget"
                    checked={announcementTargetType === 'COURSE_WIDE'}
                    onChange={() => setAnnouncementTargetType('COURSE_WIDE')}
                    disabled={submitting}
                  />
                  <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {t('broadcast.targetCourseWide')}
                  </span>
                </label>
              )}

              {!isAdmin && (
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '9px 10px',
                    borderRadius: 'var(--radius-md)',
                    border: announcementTargetType === 'ALL_ASSIGNED_COHORTS' ? '1.5px solid var(--primary)' : '1px solid var(--border-subtle)',
                    backgroundColor: announcementTargetType === 'ALL_ASSIGNED_COHORTS' ? 'rgba(0, 85, 165, 0.08)' : 'var(--bg-base)',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="radio"
                    name="announcementTarget"
                    checked={announcementTargetType === 'ALL_ASSIGNED_COHORTS'}
                    onChange={() => setAnnouncementTargetType('ALL_ASSIGNED_COHORTS')}
                    disabled={submitting}
                  />
                  <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {t('dashboard.tutor.studio.modals.allMyCohorts')}
                  </span>
                </label>
              )}

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '9px 10px',
                  borderRadius: 'var(--radius-md)',
                  border: announcementTargetType === 'SINGLE_COHORT' ? '1.5px solid var(--primary)' : '1px solid var(--border-subtle)',
                  backgroundColor: announcementTargetType === 'SINGLE_COHORT' ? 'rgba(0, 85, 165, 0.08)' : 'var(--bg-base)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="radio"
                  name="announcementTarget"
                  checked={announcementTargetType === 'SINGLE_COHORT'}
                  onChange={() => setAnnouncementTargetType('SINGLE_COHORT')}
                  disabled={submitting}
                />
                <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {t('dashboard.tutor.studio.modals.oneCohort')}
                </span>
              </label>
            </div>

            {noAssignedCohortsForTutor && (
              <p style={{ fontSize: '0.78rem', color: '#DC2626', margin: '8px 0 0 0' }}>
                {t('studentPortal.announcements.noCohortsWarning')}
              </p>
            )}

            {announcementTargetType === 'SINGLE_COHORT' && (
              <div style={{ marginTop: '10px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  {t('dashboard.tutor.studio.modals.selectCohort')} *
                </label>
                <select
                  value={announcementCohortId || activeCohortId || (tutorCohorts[0]?.id ?? '')}
                  onChange={(e) => setAnnouncementCohortId(e.target.value)}
                  disabled={submitting || tutorCohorts.length === 0}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '0.84rem',
                    backgroundColor: 'var(--bg-base)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {tutorCohorts.map((cohort) => (
                    <option key={cohort.id} value={cohort.id}>
                      {cohort.name}{cohort.code ? ` (${cohort.code})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Pin Toggle */}
          <div
            onClick={() => !submitting && setAnnouncementIsPinned(!announcementIsPinned)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '9px 12px',
              borderRadius: 'var(--radius-md)',
              border: `1px solid ${announcementIsPinned ? '#FDE68A' : 'var(--border-subtle)'}`,
              backgroundColor: announcementIsPinned ? '#FFFBEB' : 'var(--bg-base)',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Pin size={14} color={announcementIsPinned ? '#B45309' : 'var(--text-muted)'} />
              <span style={{ fontSize: '0.82rem', fontWeight: 600, color: announcementIsPinned ? '#92400E' : 'var(--text-primary)' }}>
                {t('broadcast.pinToggle')}
              </span>
            </div>
            <input
              type="checkbox"
              checked={announcementIsPinned}
              disabled={submitting}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => setAnnouncementIsPinned(e.target.checked)}
              style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: 'var(--primary)' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
              {t('dashboard.tutor.studio.modals.messageLabel')} *
            </label>
            <textarea
              rows={4}
              required
              placeholder={t('dashboard.tutor.studio.modals.messagePlaceholder')}
              value={announcementContent}
              onChange={(e) => setAnnouncementContent(e.target.value)}
              disabled={submitting}
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.86rem',
                fontFamily: 'inherit',
                backgroundColor: 'var(--bg-base)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '4px' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="canvas-btn"
              style={{ fontSize: '0.84rem' }}
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={submitting || noAssignedCohortsForTutor}
              className="canvas-btn canvas-btn-primary"
              style={{ fontSize: '0.84rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              {submitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>{t('dashboard.tutor.studio.modals.posting')}</span>
                </>
              ) : (
                <span>{isEditing ? t('broadcast.saveChanges') : t('dashboard.tutor.studio.modals.btnPost')}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default PostAnnouncementModal;
