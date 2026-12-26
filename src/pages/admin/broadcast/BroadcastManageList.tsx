import React from 'react';
import { Search, Radio, Pin, FileText, Trash2, Edit3 } from 'lucide-react';
import type { SupportAnnouncementDTO } from '../../../core/services/SupportTicketService';
import { BROADCAST_CATEGORIES, getCategoryMeta } from './BroadcastCategoryMeta';
import { useTranslation } from '../../../context/I18nContext';

interface BroadcastManageListProps {
  announcements: SupportAnnouncementDTO[];
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  categoryFilter: string;
  setCategoryFilter: (val: string) => void;
  targetFilter: string;
  setTargetFilter: (val: string) => void;
  onComposeNew: () => void;
  onEditBroadcast: (ann: SupportAnnouncementDTO) => void;
  onCloneToComposer: (ann: SupportAnnouncementDTO) => void;
  onTogglePin: (ann: SupportAnnouncementDTO) => void;
  onDeleteBroadcast: (id: string) => void;
}

export const BroadcastManageList: React.FC<BroadcastManageListProps> = ({
  announcements,
  searchQuery,
  setSearchQuery,
  categoryFilter,
  setCategoryFilter,
  targetFilter,
  setTargetFilter,
  onComposeNew,
  onEditBroadcast,
  onCloneToComposer,
  onTogglePin,
  onDeleteBroadcast,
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

  const filteredAnnouncements = announcements.filter((ann) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      ann.title.toLowerCase().includes(q) ||
      ann.content.toLowerCase().includes(q) ||
      (ann.author_name || '').toLowerCase().includes(q) ||
      (ann.cohort_name || '').toLowerCase().includes(q) ||
      (ann.course_title || '').toLowerCase().includes(q);
    const matchesCat = categoryFilter === 'ALL' || (ann.category || '').toUpperCase() === categoryFilter;
    const matchesTarget = targetFilter === 'ALL' || (ann.target_type || 'PLATFORM_WIDE') === targetFilter;
    return matchesSearch && matchesCat && matchesTarget;
  });

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-xl)',
        padding: '20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
      }}
    >
      {/* Search & Filters Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', flex: 1 }}>
          <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: '340px' }}>
            <Search size={15} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('broadcast.searchPlaceholder')}
              style={{
                width: '100%',
                padding: '8px 12px 8px 34px',
                fontSize: '0.82rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-base)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            style={{
              padding: '8px 10px',
              fontSize: '0.82rem',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-base)',
              color: 'var(--text-primary)',
            }}
          >
            <option value="ALL">{t('broadcast.filterAllCategories')}</option>
            {BROADCAST_CATEGORIES.map((catId) => {
              const meta = getCategoryMeta(catId);
              return (
                <option key={catId} value={catId}>
                  {t(meta.labelKey) || meta.fallbackLabel}
                </option>
              );
            })}
          </select>

          <select
            value={targetFilter}
            onChange={(e) => setTargetFilter(e.target.value)}
            style={{
              padding: '8px 10px',
              fontSize: '0.82rem',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-base)',
              color: 'var(--text-primary)',
            }}
          >
            <option value="ALL">{t('broadcast.filterAllTargets')}</option>
            <option value="PLATFORM_WIDE">{t('broadcast.targetPlatformWide')}</option>
            <option value="SINGLE_COHORT">{t('broadcast.targetSingleCohort')}</option>
            <option value="ALL_ASSIGNED_COHORTS">{t('broadcast.targetAssignedCohorts')}</option>
            <option value="COURSE_WIDE">{t('broadcast.targetCourseWide')}</option>
          </select>
        </div>

        <button
          onClick={onComposeNew}
          className="btn btn-primary btn-sm"
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <Radio size={14} />
          <span>{t('broadcast.newBroadcast')}</span>
        </button>
      </div>

      {/* Bulletins List */}
      {filteredAnnouncements.length === 0 ? (
        <div style={{ padding: '48px 20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
          <div>{t('broadcast.noMatches')}</div>
          <button
            onClick={onComposeNew}
            className="btn btn-secondary btn-sm"
            style={{ marginTop: '12px' }}
          >
            {t('broadcast.newBroadcast')}
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {filteredAnnouncements.map((ann) => {
            const meta = getCategoryMeta(ann.category);
            const canEdit = ann.can_edit !== false;
            const canDelete = ann.can_delete !== false;

            return (
              <div
                key={ann.id}
                style={{
                  padding: '16px 18px',
                  backgroundColor: 'var(--bg-base)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-lg)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  borderLeft: ann.is_pinned ? '3px solid var(--primary)' : '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        fontSize: '0.66rem',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '4px',
                        backgroundColor: meta.badgeBg,
                        color: meta.badgeColor,
                        border: `1px solid ${meta.border}`,
                        textTransform: 'uppercase',
                      }}
                    >
                      {t(meta.labelKey) || meta.fallbackLabel}
                    </span>

                    {ann.is_pinned && (
                      <span
                        style={{
                          fontSize: '0.66rem',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '4px',
                          backgroundColor: '#FEF3C7',
                          color: '#92400E',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <Pin size={11} />
                        <span>{t('broadcast.pinnedBadge')}</span>
                      </span>
                    )}

                    <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      {t('broadcast.targetPrefix')}: <strong style={{ color: 'var(--text-primary)' }}>{getTargetLabel(ann)}</strong>
                    </span>

                    {ann.course_title && ann.target_type !== 'COURSE_WIDE' && (
                      <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        • {ann.course_title}
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    {canEdit && (
                      <button
                        onClick={() => onTogglePin(ann)}
                        className="btn btn-secondary btn-sm"
                        style={{ fontSize: '0.74rem', padding: '4px 8px', display: 'flex', alignItems: 'center', gap: '4px' }}
                        title={ann.is_pinned ? t('broadcast.unpinAction') : t('broadcast.pinAction')}
                      >
                        <Pin size={12} />
                        <span>{ann.is_pinned ? t('broadcast.unpinAction') : t('broadcast.pinAction')}</span>
                      </button>
                    )}

                    {canEdit && (
                      <button
                        onClick={() => onEditBroadcast(ann)}
                        className="btn btn-secondary btn-sm"
                        style={{ fontSize: '0.74rem', padding: '4px 8px', display: 'flex', alignItems: 'center', gap: '4px' }}
                      >
                        <Edit3 size={12} />
                        <span>{t('common.edit')}</span>
                      </button>
                    )}

                    <button
                      onClick={() => onCloneToComposer(ann)}
                      className="btn btn-secondary btn-sm"
                      style={{ fontSize: '0.74rem', padding: '4px 8px', display: 'flex', alignItems: 'center', gap: '4px' }}
                    >
                      <FileText size={12} />
                      <span>{t('broadcast.cloneAction')}</span>
                    </button>

                    {canDelete && (
                      <button
                        onClick={() => onDeleteBroadcast(ann.id)}
                        className="btn btn-secondary btn-sm"
                        style={{
                          fontSize: '0.74rem',
                          padding: '4px 8px',
                          color: '#DC2626',
                          borderColor: '#FECACA',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <Trash2 size={12} />
                        <span>{t('broadcast.deleteAction')}</span>
                      </button>
                    )}
                  </div>
                </div>

                <h4 style={{ fontSize: '0.96rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                  {ann.title}
                </h4>

                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  {ann.author_name || ann.author} • {ann.date}
                </div>

                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0, whiteSpace: 'pre-line' }}>
                  {ann.content}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
