import React from 'react';
import {
  Radio,
  Sparkles,
  Wrench,
  HelpCircle,
  Pin,
  Send,
  AlertCircle,
  CheckCircle2,
  Eye,
  X,
  Save,
} from 'lucide-react';
import { BROADCAST_CATEGORIES, getCategoryMeta, type BroadcastCategory } from './BroadcastCategoryMeta';
import { useTranslation } from '../../../context/I18nContext';

export interface BroadcastCohortOption {
  id: string;
  name: string;
  code?: string;
}

export interface BroadcastCourseOption {
  id: string;
  title: string;
}

export type AdminTargetType = 'PLATFORM_WIDE' | 'SINGLE_COHORT' | 'COURSE_WIDE';

interface BroadcastComposerProps {
  editingId: string | null;
  title: string;
  setTitle: (val: string) => void;
  category: BroadcastCategory;
  setCategory: (val: BroadcastCategory) => void;
  targetType: AdminTargetType;
  setTargetType: (val: AdminTargetType) => void;
  cohortId: string;
  setCohortId: (val: string) => void;
  courseId: string;
  setCourseId: (val: string) => void;
  cohorts: BroadcastCohortOption[];
  courses: BroadcastCourseOption[];
  content: string;
  setContent: (val: string) => void;
  isPinned: boolean;
  setIsPinned: (val: boolean) => void;
  isPublishing: boolean;
  publishError: string | null;
  publishSuccessMessage: string | null;
  onPublish: (e: React.FormEvent) => void;
  onClear: () => void;
  onCancelEdit: () => void;
  onApplyTemplate: (type: 'UPDATE' | 'MAINTENANCE' | 'SUPPORT') => void;
  userFullName?: string;
}

export const BroadcastComposer: React.FC<BroadcastComposerProps> = ({
  editingId,
  title,
  setTitle,
  category,
  setCategory,
  targetType,
  setTargetType,
  cohortId,
  setCohortId,
  courseId,
  setCourseId,
  cohorts,
  courses,
  content,
  setContent,
  isPinned,
  setIsPinned,
  isPublishing,
  publishError,
  publishSuccessMessage,
  onPublish,
  onClear,
  onCancelEdit,
  onApplyTemplate,
  userFullName,
}) => {
  const { t } = useTranslation();
  const currentCategoryMeta = getCategoryMeta(category);

  const selectedCohortName = cohorts.find((c) => c.id === cohortId)?.name;
  const selectedCourseTitle = courses.find((c) => c.id === courseId)?.title;

  const previewTargetLabel =
    targetType === 'SINGLE_COHORT'
      ? selectedCohortName || t('broadcast.selectCohort')
      : targetType === 'COURSE_WIDE'
      ? selectedCourseTitle || t('broadcast.selectCourse')
      : t('broadcast.targetPlatformWide');

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '20px', alignItems: 'start' }}>
      {/* Left Column: Composer Controls */}
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-xl)',
          padding: '22px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <h2 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Radio size={17} color="var(--primary)" />
            <span>{editingId ? t('broadcast.editingHeading') : t('broadcast.composerHeading')}</span>
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="btn btn-secondary btn-sm"
              style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.76rem' }}
            >
              <X size={13} />
              <span>{t('common.cancel')}</span>
            </button>
          )}
        </div>

        {/* Quick Templates */}
        {!editingId && (
          <div style={{ backgroundColor: 'var(--bg-base)', padding: '10px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
              {t('broadcast.presetsLabel')}
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => onApplyTemplate('UPDATE')}
                className="btn btn-secondary btn-sm"
                style={{ fontSize: '0.74rem', padding: '4px 10px', display: 'flex', alignItems: 'center', gap: '5px' }}
              >
                <Sparkles size={12} />
                <span>{t('broadcast.catPlatformUpdate')}</span>
              </button>
              <button
                type="button"
                onClick={() => onApplyTemplate('MAINTENANCE')}
                className="btn btn-secondary btn-sm"
                style={{ fontSize: '0.74rem', padding: '4px 10px', display: 'flex', alignItems: 'center', gap: '5px' }}
              >
                <Wrench size={12} />
                <span>{t('broadcast.catMaintenance')}</span>
              </button>
              <button
                type="button"
                onClick={() => onApplyTemplate('SUPPORT')}
                className="btn btn-secondary btn-sm"
                style={{ fontSize: '0.74rem', padding: '4px 10px', display: 'flex', alignItems: 'center', gap: '5px' }}
              >
                <HelpCircle size={12} />
                <span>{t('broadcast.catHelpSupport')}</span>
              </button>
            </div>
          </div>
        )}

        <form onSubmit={onPublish} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          {/* Audience Target Selector */}
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              {t('broadcast.audienceLabel')}
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: '8px' }}>
              {([
                { id: 'PLATFORM_WIDE', label: t('broadcast.targetPlatformWide') },
                { id: 'SINGLE_COHORT', label: t('broadcast.targetSingleCohort') },
                { id: 'COURSE_WIDE', label: t('broadcast.targetCourseWide') },
              ] as const).map((opt) => {
                const selected = targetType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTargetType(opt.id)}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-md)',
                      border: `1.5px solid ${selected ? 'var(--primary)' : 'var(--border-subtle)'}`,
                      backgroundColor: selected ? 'rgba(0, 85, 165, 0.08)' : 'var(--bg-base)',
                      color: selected ? 'var(--primary)' : 'var(--text-primary)',
                      fontWeight: selected ? 700 : 500,
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {targetType === 'SINGLE_COHORT' && (
              <div style={{ marginTop: '10px' }}>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  {t('broadcast.cohortLabel')} <span style={{ color: '#DC2626' }}>*</span>
                </label>
                <select
                  value={cohortId}
                  onChange={(e) => setCohortId(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    fontSize: '0.84rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--bg-base)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option value="">{t('broadcast.selectCohort')}</option>
                  {cohorts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}{c.code ? ` (${c.code})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {targetType === 'COURSE_WIDE' && (
              <div style={{ marginTop: '10px' }}>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  {t('broadcast.courseLabel')} <span style={{ color: '#DC2626' }}>*</span>
                </label>
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    fontSize: '0.84rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--bg-base)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option value="">{t('broadcast.selectCourse')}</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Category Selector */}
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              {t('broadcast.categoryLabel')}
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '8px' }}>
              {BROADCAST_CATEGORIES.map((catId) => {
                const meta = getCategoryMeta(catId);
                const isSelected = category === catId;
                return (
                  <button
                    key={catId}
                    type="button"
                    onClick={() => setCategory(catId)}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-md)',
                      border: `1.5px solid ${isSelected ? 'var(--primary)' : 'var(--border-subtle)'}`,
                      backgroundColor: isSelected ? 'rgba(0, 85, 165, 0.08)' : 'var(--bg-base)',
                      color: isSelected ? 'var(--primary)' : 'var(--text-primary)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontWeight: isSelected ? 700 : 500,
                      fontSize: '0.78rem',
                    }}
                  >
                    {meta.icon}
                    <span>{t(meta.labelKey) || meta.fallbackLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Title Input */}
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              {t('broadcast.headlineLabel')} <span style={{ color: '#DC2626' }}>*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('broadcast.headlinePlaceholder')}
              required
              style={{
                width: '100%',
                padding: '10px 12px',
                fontSize: '0.86rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-base)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          {/* Pinned Toggle */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 12px',
              backgroundColor: isPinned ? '#FFFBEB' : 'var(--bg-base)',
              border: `1px solid ${isPinned ? '#FDE68A' : 'var(--border-subtle)'}`,
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
            }}
            onClick={() => setIsPinned(!isPinned)}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Pin size={15} color={isPinned ? '#B45309' : 'var(--text-muted)'} />
              <span style={{ fontSize: '0.82rem', fontWeight: 600, color: isPinned ? '#92400E' : 'var(--text-primary)' }}>
                {t('broadcast.pinToggle')}
              </span>
            </div>
            <input
              type="checkbox"
              checked={isPinned}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => setIsPinned(e.target.checked)}
              style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: 'var(--primary)' }}
            />
          </div>

          {/* Message Body */}
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              {t('broadcast.contentLabel')} <span style={{ color: '#DC2626' }}>*</span>
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={7}
              placeholder={t('broadcast.contentPlaceholder')}
              required
              style={{
                width: '100%',
                padding: '10px 12px',
                fontSize: '0.84rem',
                lineHeight: 1.5,
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-base)',
                color: 'var(--text-primary)',
                resize: 'vertical',
                fontFamily: 'inherit',
              }}
            />
          </div>

          {publishError && (
            <div
              style={{
                padding: '10px 12px',
                backgroundColor: '#FEF2F2',
                border: '1px solid #FCA5A5',
                borderRadius: 'var(--radius-md)',
                color: '#DC2626',
                fontSize: '0.82rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <AlertCircle size={15} />
              <span>{publishError}</span>
            </div>
          )}

          {publishSuccessMessage && (
            <div
              style={{
                padding: '10px 12px',
                backgroundColor: '#ECFDF5',
                border: '1px solid #A7F3D0',
                borderRadius: 'var(--radius-md)',
                color: '#059669',
                fontSize: '0.82rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <CheckCircle2 size={15} />
              <span>{publishSuccessMessage}</span>
            </div>
          )}

          <div style={{ display: 'flex', gap: '10px', paddingTop: '2px', flexWrap: 'wrap' }}>
            <button
              type="submit"
              disabled={isPublishing}
              className="btn btn-primary"
              style={{
                flex: 1,
                minWidth: '160px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '10px 16px',
              }}
            >
              {editingId ? <Save size={15} /> : <Send size={15} />}
              <span>
                {isPublishing
                  ? t('broadcast.publishing')
                  : editingId
                  ? t('broadcast.saveChanges')
                  : t('broadcast.publishAction')}
              </span>
            </button>
            <button
              type="button"
              onClick={editingId ? onCancelEdit : onClear}
              className="btn btn-secondary"
              style={{ padding: '10px 16px' }}
            >
              {editingId ? t('common.cancel') : t('broadcast.clearAction')}
            </button>
          </div>
        </form>
      </div>

      {/* Right Column: Live Preview */}
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-xl)',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Eye size={16} color="var(--primary)" />
            <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              {t('broadcast.previewHeading')}
            </span>
          </div>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            {previewTargetLabel}
          </span>
        </div>

        <div
          style={{
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-lg)',
            padding: '16px',
            backgroundColor: 'var(--bg-base)',
            borderLeft: isPinned ? '3px solid var(--primary)' : '1px solid var(--border-subtle)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <span
                style={{
                  fontSize: '0.66rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  padding: '2px 7px',
                  borderRadius: '4px',
                  backgroundColor: currentCategoryMeta.badgeBg,
                  color: currentCategoryMeta.badgeColor,
                  border: `1px solid ${currentCategoryMeta.border}`,
                }}
              >
                {t(currentCategoryMeta.labelKey) || currentCategoryMeta.fallbackLabel}
              </span>
              {isPinned && (
                <span
                  style={{
                    fontSize: '0.66rem',
                    fontWeight: 700,
                    padding: '2px 7px',
                    borderRadius: '4px',
                    backgroundColor: '#FEF3C7',
                    color: '#92400E',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '3px',
                  }}
                >
                  <Pin size={10} />
                  <span>{t('broadcast.pinnedBadge')}</span>
                </span>
              )}
            </div>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
              {t('broadcast.justNow')}
            </span>
          </div>

          <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px 0', lineHeight: 1.35 }}>
            {title.trim() || t('broadcast.previewTitlePlaceholder')}
          </h4>

          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
            {userFullName || 'Admin'} • {previewTargetLabel}
          </div>

          <p
            style={{
              fontSize: '0.84rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.5,
              margin: 0,
              whiteSpace: 'pre-line',
            }}
          >
            {content.trim() || t('broadcast.previewContentPlaceholder')}
          </p>
        </div>
      </div>
    </div>
  );
};
