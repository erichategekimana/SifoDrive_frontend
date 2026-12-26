import React, { useEffect, useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bell,
  Search,
  ArrowLeft,
  Pin,
  Calendar,
  Users,
  BookOpen,
  Filter,
} from 'lucide-react';
import { SupportTicketService, type SupportAnnouncementDTO } from '../../core/services/SupportTicketService';
import { Spinner } from '../../components/common/Spinner';
import { useTranslation } from '../../context/I18nContext';

export const AnnouncementsView: React.FC = () => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const highlightedId = searchParams.get('id');

  const [announcements, setAnnouncements] = useState<SupportAnnouncementDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(highlightedId);

  useEffect(() => {
    const fetchAnnouncements = async () => {
      try {
        setLoading(true);
        const data = await SupportTicketService.getInstance().getAnnouncements();
        setAnnouncements(data || []);
      } catch (err) {
        console.error('Failed to load announcements from database:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnnouncements();
  }, []);

  useEffect(() => {
    if (highlightedId) {
      setExpandedId(highlightedId);
      const element = document.getElementById(`announcement-${highlightedId}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [highlightedId, announcements]);

  const categories = useMemo(() => {
    const cats = new Set<string>();
    announcements.forEach((a) => {
      if (a.category) cats.add(a.category);
    });
    return Array.from(cats);
  }, [announcements]);

  const filteredAnnouncements = useMemo(() => {
    let result = [...announcements];

    if (selectedCategory !== 'ALL') {
      result = result.filter((a) => a.category === selectedCategory);
    }

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      result = result.filter(
        (a) =>
          a.title?.toLowerCase().includes(q) ||
          a.content?.toLowerCase().includes(q) ||
          a.author_name?.toLowerCase().includes(q) ||
          a.cohort_name?.toLowerCase().includes(q) ||
          a.course_title?.toLowerCase().includes(q)
      );
    }

    result.sort((a, b) => {
      if (a.is_pinned && !b.is_pinned) return -1;
      if (!a.is_pinned && b.is_pinned) return 1;
      const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
      const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
      return timeB - timeA;
    });

    return result;
  }, [announcements, selectedCategory, searchTerm]);

  const formatDate = (dateStr?: string, createdStr?: string) => {
    if (dateStr) return dateStr;
    if (createdStr) {
      try {
        return new Date(createdStr).toLocaleDateString([], {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        });
      } catch {
        return createdStr;
      }
    }
    return '';
  };

  const getTargetLabel = (ann: SupportAnnouncementDTO): string => {
    if (ann.target_type === 'SINGLE_COHORT') {
      return ann.cohort_name || t('broadcast.targetSingleCohort');
    }
    if (ann.target_type === 'ALL_ASSIGNED_COHORTS') {
      return t('broadcast.targetAssignedCohorts');
    }
    if (ann.target_type === 'COURSE_WIDE') {
      return ann.course_title || ann.course_name || t('broadcast.targetCourseWide');
    }
    return t('broadcast.targetPlatformWide');
  };

  if (loading) {
    return (
      <div style={{ maxWidth: '1040px', padding: '40px 0', display: 'flex', justifyContent: 'center' }}>
        <Spinner message={t('announcements.loading')} />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1040px', margin: 0, display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top Header Card */}
      <div
        style={{
          background: 'var(--bg-surface)',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-subtle)',
          padding: '20px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div>
          <Link
            to="/dashboard"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              color: 'var(--primary)',
              fontSize: '0.84rem',
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            <ArrowLeft size={15} />
            <span>{t('announcements.backToDashboard')}</span>
          </Link>
          <h1 style={{ fontSize: '1.55rem', fontWeight: 800, margin: '8px 0 0 0', color: 'var(--text-primary)' }}>
            {t('announcements.pageTitle')}
          </h1>
        </div>

        <div
          style={{
            padding: '6px 12px',
            borderRadius: 'var(--radius-full)',
            background: 'var(--bg-surface-elevated)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-secondary)',
            fontSize: '0.82rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Bell size={14} />
          <span>{t('announcements.totalCount', { count: announcements.length })}</span>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div
        style={{
          background: 'var(--bg-surface)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-subtle)',
          padding: '14px 16px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 220px' }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
            }}
          />
          <input
            type="text"
            placeholder={t('announcements.searchPlaceholder')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 12px 8px 34px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              background: 'var(--bg-surface-elevated)',
              color: 'var(--text-primary)',
              fontSize: '0.86rem',
            }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Filter size={14} color="var(--text-muted)" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              background: 'var(--bg-surface-elevated)',
              color: 'var(--text-primary)',
              fontSize: '0.84rem',
              cursor: 'pointer',
            }}
          >
            <option value="ALL">{t('broadcast.filterAllCategories')}</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Announcements List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {filteredAnnouncements.length === 0 ? (
          <div
            style={{
              background: 'var(--bg-surface)',
              borderRadius: 'var(--radius-lg)',
              border: '1px dashed var(--border-subtle)',
              padding: '44px 20px',
              textAlign: 'center',
              color: 'var(--text-secondary)',
            }}
          >
            <Bell size={32} style={{ margin: '0 auto 10px auto', color: 'var(--text-muted)' }} />
            <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 6px 0', color: 'var(--text-primary)' }}>
              {t('announcements.emptyTitle')}
            </h3>
            <p style={{ fontSize: '0.84rem', margin: 0, color: 'var(--text-muted)' }}>
              {searchTerm || selectedCategory !== 'ALL'
                ? t('announcements.emptyFiltered')
                : t('announcements.emptyDefault')}
            </p>
          </div>
        ) : (
          filteredAnnouncements.map((ann) => {
            const isExpanded = expandedId === ann.id;
            const isHighlighted = highlightedId === ann.id;
            const authorDisplay = ann.author_name || ann.author || t('announcements.defaultAuthor');

            return (
              <div
                id={`announcement-${ann.id}`}
                key={ann.id}
                style={{
                  background: 'var(--bg-surface)',
                  borderRadius: 'var(--radius-lg)',
                  border: `1px solid ${isHighlighted || ann.is_pinned ? 'var(--primary)' : 'var(--border-subtle)'}`,
                  padding: '20px 22px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
                      {authorDisplay}
                    </span>
                    <span>•</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Calendar size={12} />
                      <span>{formatDate(ann.date, ann.created_at)}</span>
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    {ann.is_pinned && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          color: '#92400E',
                          background: '#FEF3C7',
                          border: '1px solid #FDE68A',
                          padding: '2px 8px',
                          borderRadius: '4px',
                        }}
                      >
                        <Pin size={11} />
                        <span>{t('broadcast.pinnedBadge')}</span>
                      </span>
                    )}

                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        color: 'var(--text-secondary)',
                        background: 'var(--bg-surface-elevated)',
                        border: '1px solid var(--border-subtle)',
                        padding: '2px 8px',
                        borderRadius: '4px',
                      }}
                    >
                      <Users size={11} />
                      <span>{getTargetLabel(ann)}</span>
                    </span>

                    {ann.course_title && ann.target_type !== 'COURSE_WIDE' && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '0.7rem',
                          fontWeight: 600,
                          color: 'var(--text-secondary)',
                          background: 'var(--bg-surface-elevated)',
                          border: '1px solid var(--border-subtle)',
                          padding: '2px 8px',
                          borderRadius: '4px',
                        }}
                      >
                        <BookOpen size={11} />
                        <span>{ann.course_title}</span>
                      </span>
                    )}
                  </div>
                </div>

                <h3 style={{ fontSize: '1.08rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                  {ann.title}
                </h3>

                <div
                  style={{
                    fontSize: '0.88rem',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.6,
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {isExpanded || !ann.content || ann.content.length <= 260
                    ? ann.content
                    : `${ann.content.slice(0, 260)}...`}
                </div>

                {ann.content && ann.content.length > 260 && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : ann.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--primary)',
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        padding: 0,
                      }}
                    >
                      {isExpanded ? t('announcements.showLess') : t('announcements.readMore')}
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
