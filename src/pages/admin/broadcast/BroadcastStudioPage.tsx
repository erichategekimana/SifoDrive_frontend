import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import {
  SupportTicketService,
  type SupportAnnouncementDTO,
} from '../../../core/services/SupportTicketService';
import { AdminService } from '../../../core/services/AdminService';
import { useAuth } from '../../../context/AuthContext';
import { useTranslation } from '../../../context/I18nContext';
import { BroadcastHeader } from './BroadcastHeader';
import { BroadcastKpiRibbon } from './BroadcastKpiRibbon';
import { BroadcastTabsNav } from './BroadcastTabsNav';
import {
  BroadcastComposer,
  type AdminTargetType,
  type BroadcastCohortOption,
  type BroadcastCourseOption,
} from './BroadcastComposer';
import { BroadcastManageList } from './BroadcastManageList';
import { BROADCAST_CATEGORIES, type BroadcastCategory } from './BroadcastCategoryMeta';

const sortAnnouncements = (list: SupportAnnouncementDTO[]): SupportAnnouncementDTO[] =>
  [...list].sort((a, b) => {
    if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
    const da = a.created_at || a.date || '';
    const db = b.created_at || b.date || '';
    return db.localeCompare(da);
  });

const normalizeCategory = (cat?: string): BroadcastCategory => {
  const upper = (cat || '').toUpperCase();
  return (BROADCAST_CATEGORIES as readonly string[]).includes(upper)
    ? (upper as BroadcastCategory)
    : 'SYSTEM_ANNOUNCEMENT';
};

export const BroadcastStudioPage: React.FC = () => {
  const supportService = SupportTicketService.getInstance();
  const adminService = AdminService.getInstance();
  const { user } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const isSystemAdmin = Boolean(user?.isSystemAdmin?.() || user?.role === 'SYSTEM_ADMIN');
  const isTrainingAdmin = Boolean(user?.isTrainingAdmin?.() || user?.role === 'TRAINING_ADMIN');
  const canAccessStudio = isSystemAdmin || isTrainingAdmin;

  const [announcements, setAnnouncements] = useState<SupportAnnouncementDTO[]>([]);
  const [cohorts, setCohorts] = useState<BroadcastCohortOption[]>([]);
  const [courses, setCourses] = useState<BroadcastCourseOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [targetFilter, setTargetFilter] = useState<string>('ALL');

  const [studioTab, setStudioTab] = useState<'composer' | 'manage'>('composer');

  // Composer / Edit Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<BroadcastCategory>('SYSTEM_ANNOUNCEMENT');
  const [targetType, setTargetType] = useState<AdminTargetType>('PLATFORM_WIDE');
  const [cohortId, setCohortId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [content, setContent] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishSuccessMessage, setPublishSuccessMessage] = useState<string | null>(null);

  const loadAnnouncements = useCallback(async (forceRefresh = false) => {
    setIsLoading(true);
    try {
      const list = await supportService.getAnnouncements({ forceRefresh });
      setAnnouncements(sortAnnouncements(list));
    } catch (err) {
      console.error('Failed to load broadcasts', err);
    } finally {
      setIsLoading(false);
    }
  }, [supportService]);

  useEffect(() => {
    if (!canAccessStudio) return;
    loadAnnouncements(false);

    Promise.all([
      adminService.getCohorts().catch(() => []),
      adminService.getCourses().catch(() => []),
    ]).then(([cohortList, courseList]) => {
      setCohorts(
        (cohortList || []).map((c: any) => ({
          id: c.id,
          name: c.name,
          code: c.code,
        }))
      );
      setCourses(
        (courseList || []).map((c: any) => ({
          id: c.id,
          title: c.title,
        }))
      );
    });
  }, [canAccessStudio, loadAnnouncements, adminService]);

  const resetComposer = () => {
    setEditingId(null);
    setTitle('');
    setContent('');
    setCategory('SYSTEM_ANNOUNCEMENT');
    setTargetType('PLATFORM_WIDE');
    setCohortId('');
    setCourseId('');
    setIsPinned(false);
    setPublishError(null);
  };

  const handlePublishBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setPublishError(t('broadcast.validationEmpty'));
      return;
    }
    if (targetType === 'SINGLE_COHORT' && !cohortId) {
      setPublishError(t('broadcast.validationCohort'));
      return;
    }
    if (targetType === 'COURSE_WIDE' && !courseId) {
      setPublishError(t('broadcast.validationCourse'));
      return;
    }

    setIsPublishing(true);
    setPublishError(null);
    setPublishSuccessMessage(null);

    const payload = {
      title: title.trim(),
      content: content.trim(),
      category,
      is_pinned: isPinned,
      target_type: targetType,
      cohort_id: targetType === 'SINGLE_COHORT' ? cohortId : null,
      course_id: targetType === 'COURSE_WIDE' ? courseId : null,
    };

    try {
      if (editingId) {
        const updated = await supportService.updateAnnouncement(editingId, payload);
        setAnnouncements((prev) =>
          sortAnnouncements(prev.map((item) => (item.id === updated.id ? updated : item)))
        );
        setPublishSuccessMessage(t('broadcast.updatedSuccess'));
        resetComposer();
        setTimeout(() => {
          setPublishSuccessMessage(null);
          setStudioTab('manage');
        }, 1200);
      } else {
        const created = await supportService.createAnnouncement(payload);
        setAnnouncements((prev) => sortAnnouncements([created, ...prev]));
        setPublishSuccessMessage(t('broadcast.publishedSuccess'));
        resetComposer();
        setTimeout(() => {
          setPublishSuccessMessage(null);
          setStudioTab('manage');
        }, 1200);
      }
    } catch (err: any) {
      setPublishError(err?.message || t('broadcast.publishFailed'));
    } finally {
      setIsPublishing(false);
    }
  };

  const handleTogglePin = async (ann: SupportAnnouncementDTO) => {
    try {
      const updated = await supportService.updateAnnouncement(ann.id, {
        is_pinned: !ann.is_pinned,
      });
      setAnnouncements((prev) =>
        sortAnnouncements(prev.map((item) => (item.id === updated.id ? updated : item)))
      );
    } catch (err: any) {
      alert(err?.message || t('broadcast.updateFailed'));
    }
  };

  const handleEditBroadcast = (ann: SupportAnnouncementDTO) => {
    setEditingId(ann.id);
    setTitle(ann.title);
    setContent(ann.content);
    setCategory(normalizeCategory(ann.category));
    const resolvedTarget: AdminTargetType =
      ann.target_type === 'SINGLE_COHORT'
        ? 'SINGLE_COHORT'
        : ann.target_type === 'COURSE_WIDE'
        ? 'COURSE_WIDE'
        : 'PLATFORM_WIDE';
    setTargetType(resolvedTarget);
    setCohortId(ann.cohort_id || ann.cohort || '');
    setCourseId(ann.course_id || ann.course || '');
    setIsPinned(Boolean(ann.is_pinned));
    setPublishError(null);
    setPublishSuccessMessage(null);
    setStudioTab('composer');
  };

  const handleDeleteBroadcast = async (id: string) => {
    if (!window.confirm(t('broadcast.confirmDelete'))) {
      return;
    }
    try {
      await supportService.deleteAnnouncement(id);
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
      if (editingId === id) {
        resetComposer();
      }
    } catch (err: any) {
      alert(err?.message || t('broadcast.deleteFailed'));
    }
  };

  const applyTemplate = (type: 'UPDATE' | 'MAINTENANCE' | 'SUPPORT') => {
    setTargetType('PLATFORM_WIDE');
    setCohortId('');
    setCourseId('');
    if (type === 'UPDATE') {
      setCategory('PLATFORM_UPDATE');
      setTitle(t('broadcast.presetUpdateTitle'));
      setContent(t('broadcast.presetUpdateBody'));
      setIsPinned(true);
    } else if (type === 'MAINTENANCE') {
      setCategory('MAINTENANCE');
      setTitle(t('broadcast.presetMaintenanceTitle'));
      setContent(t('broadcast.presetMaintenanceBody'));
      setIsPinned(true);
    } else {
      setCategory('HELP_SUPPORT');
      setTitle(t('broadcast.presetSupportTitle'));
      setContent(t('broadcast.presetSupportBody'));
      setIsPinned(false);
    }
  };

  if (!canAccessStudio) {
    return (
      <div style={{ maxWidth: '540px', padding: '24px 0' }}>
        <div
          className="glass-panel"
          style={{
            padding: '32px',
            borderRadius: 'var(--radius-xl)',
            border: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', color: '#DC2626' }}>
            <ShieldAlert size={22} />
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
              {t('broadcast.accessRequiredTitle')}
            </h2>
          </div>
          <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '20px' }}>
            {t('broadcast.accessRequiredBody')}
          </p>
          <button
            onClick={() => navigate('/admin/tickets')}
            className="btn btn-secondary btn-sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <ArrowLeft size={15} />
            <span>{t('broadcast.ticketsDesk')}</span>
          </button>
        </div>
      </div>
    );
  }

  const totalCount = announcements.length;
  const pinnedCount = announcements.filter((a) => a.is_pinned).length;
  const platformCount = announcements.filter((a) => !a.target_type || a.target_type === 'PLATFORM_WIDE').length;
  const targetedCount = totalCount - platformCount;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '1360px', paddingBottom: '48px' }}>
      <BroadcastHeader
        onBackToTickets={() => navigate('/admin/tickets')}
        onRefresh={() => loadAnnouncements(true)}
        isLoading={isLoading}
      />

      <BroadcastKpiRibbon
        totalCount={totalCount}
        platformCount={platformCount}
        targetedCount={targetedCount}
        pinnedCount={pinnedCount}
      />

      <BroadcastTabsNav
        studioTab={studioTab}
        onTabChange={setStudioTab}
        announcementsCount={announcements.length}
        isEditing={Boolean(editingId)}
      />

      {studioTab === 'composer' && (
        <BroadcastComposer
          editingId={editingId}
          title={title}
          setTitle={setTitle}
          category={category}
          setCategory={setCategory}
          targetType={targetType}
          setTargetType={setTargetType}
          cohortId={cohortId}
          setCohortId={setCohortId}
          courseId={courseId}
          setCourseId={setCourseId}
          cohorts={cohorts}
          courses={courses}
          content={content}
          setContent={setContent}
          isPinned={isPinned}
          setIsPinned={setIsPinned}
          isPublishing={isPublishing}
          publishError={publishError}
          publishSuccessMessage={publishSuccessMessage}
          onPublish={handlePublishBroadcast}
          onClear={resetComposer}
          onCancelEdit={() => {
            resetComposer();
            setStudioTab('manage');
          }}
          onApplyTemplate={applyTemplate}
          userFullName={user?.fullName}
        />
      )}

      {studioTab === 'manage' && (
        <BroadcastManageList
          announcements={announcements}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          categoryFilter={categoryFilter}
          setCategoryFilter={setCategoryFilter}
          targetFilter={targetFilter}
          setTargetFilter={setTargetFilter}
          onComposeNew={() => {
            resetComposer();
            setStudioTab('composer');
          }}
          onEditBroadcast={handleEditBroadcast}
          onCloneToComposer={(ann) => {
            setEditingId(null);
            setTitle(ann.title);
            setContent(ann.content);
            setCategory(normalizeCategory(ann.category));
            setTargetType(
              ann.target_type === 'SINGLE_COHORT'
                ? 'SINGLE_COHORT'
                : ann.target_type === 'COURSE_WIDE'
                ? 'COURSE_WIDE'
                : 'PLATFORM_WIDE'
            );
            setCohortId(ann.cohort_id || ann.cohort || '');
            setCourseId(ann.course_id || ann.course || '');
            setIsPinned(Boolean(ann.is_pinned));
            setPublishError(null);
            setStudioTab('composer');
          }}
          onTogglePin={handleTogglePin}
          onDeleteBroadcast={handleDeleteBroadcast}
        />
      )}
    </div>
  );
};

export default BroadcastStudioPage;
