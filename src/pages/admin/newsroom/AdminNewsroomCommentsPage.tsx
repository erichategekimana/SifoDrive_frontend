import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  MessageSquare,
  Search,
  Check,
  EyeOff,
  Trash2,
  ExternalLink,
  X,
} from 'lucide-react';
import {
  useAdminSettingsData,
  DEFAULT_PUBLIC_NEWSROOM,
  DEFAULT_NEWSROOM_ARTICLES,
} from '../../../features/settings/hooks/useAdminSettingsData';
import type {
  NewsArticle,
  NewsArticleComment,
  PublicNewsroomConfig,
} from '../../../features/settings/types';
import {
  persistPlatformConfigToLocal,
  subscribePlatformConfig,
  ensurePlatformConfigLoaded,
} from '../../../utils/platformConfigStore';
import { useTranslation } from '../../../context/I18nContext';
import { useTheme } from '../../../context/ThemeContext';
import { useToast } from '../../../context/ToastContext';

const COMMENTS_PER_PAGE = 20;

export const AdminNewsroomCommentsPage: React.FC = () => {
  const navigate = useNavigate();
  const { language } = useTranslation();
  const { theme } = useTheme();
  const { showToast } = useToast();
  const isRw = language === 'rw';
  const isDark = theme === 'dark';

  const { platformConfig, setPlatformConfig } = useAdminSettingsData();

  const [statusFilter, setStatusFilter] = useState<'pending' | 'approved' | 'hidden'>('pending');
  const [articleFilter, setArticleFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [liveComments, setLiveComments] = useState<NewsArticleComment[] | null>(null);

  useEffect(() => {
    const unsubscribe = subscribePlatformConfig((config) => {
      if (Array.isArray(config.publicNewsroom?.comments)) {
        setLiveComments(config.publicNewsroom.comments);
      }
    });
    ensurePlatformConfigLoaded(true);
    return unsubscribe;
  }, []);

  const currentNewsroom: PublicNewsroomConfig = useMemo(() => {
    const incoming = platformConfig.publicNewsroom;
    return {
      ...DEFAULT_PUBLIC_NEWSROOM,
      ...(incoming || {}),
      articles:
        incoming?.articles && Array.isArray(incoming.articles) && incoming.articles.length > 0
          ? incoming.articles
          : DEFAULT_NEWSROOM_ARTICLES,
      comments: Array.isArray(incoming?.comments) ? incoming.comments : [],
    };
  }, [platformConfig.publicNewsroom]);

  const articles: NewsArticle[] = currentNewsroom.articles || [];
  const comments: NewsArticleComment[] = liveComments ?? currentNewsroom.comments ?? [];

  const persistComments = (nextComments: NewsArticleComment[], toastMsg: string) => {
    const nextNewsroom: PublicNewsroomConfig = {
      ...currentNewsroom,
      comments: nextComments,
    };
    const nextConfig = {
      ...platformConfig,
      publicNewsroom: nextNewsroom,
    };
    setLiveComments(nextComments);
    setPlatformConfig(nextConfig);
    try {
      persistPlatformConfigToLocal(nextConfig);
      window.dispatchEvent(new CustomEvent('sifo_platform_config_updated', { detail: nextConfig }));
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const ch = new BroadcastChannel('sifo_platform_sync');
        ch.postMessage({ publicNewsroom: nextNewsroom });
        ch.close();
      }
      if (import.meta.env.DEV) {
        fetch('/platform-settings-sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(nextConfig),
        }).catch(() => {});
      }
    } catch (err) {
      console.warn('Failed to persist comments update', err);
      showToast(isRw ? 'Guhindura igitekerezo byanze.' : 'Failed to save comment update.', 'error');
      return;
    }
    showToast(toastMsg, 'success');
  };

  const handleUpdateStatus = (commentId: string, status: 'approved' | 'hidden') => {
    const nextComments = comments.map((c) => (c.id === commentId ? { ...c, status } : c));
    persistComments(
      nextComments,
      status === 'approved'
        ? isRw ? 'Igitekerezo cyemejwe' : 'Comment approved'
        : isRw ? 'Igitekerezo cyahishwe' : 'Comment hidden'
    );
  };

  const handleDelete = (commentId: string) => {
    const nextComments = comments.filter((c) => c.id !== commentId);
    persistComments(nextComments, isRw ? 'Igitekerezo cyasibwe' : 'Comment deleted');
  };

  const articleTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    articles.forEach((a) => {
      map.set(a.id, (isRw ? a.title.rw : a.title.en) || a.title.en || a.title.rw || a.id);
    });
    return map;
  }, [articles, isRw]);

  const commentArticleOptions = useMemo(() => {
    const ids = Array.from(new Set(comments.map((c) => c.articleId)));
    return ids.map((id) => ({
      id,
      title: articleTitleMap.get(id) || id,
    }));
  }, [comments, articleTitleMap]);

  const filteredComments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return comments.filter((c) => {
      if (c.status !== statusFilter) return false;
      if (articleFilter !== 'all' && c.articleId !== articleFilter) return false;
      if (q) {
        const articleTitle = (articleTitleMap.get(c.articleId) || c.articleId).toLowerCase();
        return (
          (c.authorName || '').toLowerCase().includes(q) ||
          (c.authorEmail || '').toLowerCase().includes(q) ||
          (c.content || '').toLowerCase().includes(q) ||
          articleTitle.includes(q)
        );
      }
      return true;
    });
  }, [comments, statusFilter, articleFilter, searchQuery, articleTitleMap]);

  const totalPages = Math.max(1, Math.ceil(filteredComments.length / COMMENTS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedComments = filteredComments.slice(
    (safePage - 1) * COMMENTS_PER_PAGE,
    safePage * COMMENTS_PER_PAGE
  );

  const cardStyle: React.CSSProperties = {
    padding: '20px 24px',
    borderRadius: '16px',
    border: isDark ? '1px solid var(--border-subtle)' : '1px solid #e2e8f0',
    background: isDark ? 'rgba(255, 255, 255, 0.02)' : '#ffffff',
    boxShadow: isDark ? 'none' : '0 4px 14px rgba(15, 23, 42, 0.03)',
  };

  return (
    <div style={{ padding: '24px 32px', maxWidth: '1360px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header Bar */}
      <div
        className="glass-panel"
        style={{
          ...cardStyle,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => navigate('/admin/newsroom')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <ArrowLeft size={15} />
            <span>{isRw ? 'Subira Inyuma' : 'Back to Newsroom'}</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                background: 'rgba(2, 132, 199, 0.12)',
                color: '#0284c7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MessageSquare size={18} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a' }}>
                {isRw ? 'Kugenzura Ibitekerezo' : 'Comments Moderation'}
              </h2>
            </div>
          </div>
        </div>
      </div>

      {/* Filters & Search Bar */}
      <div
        className="glass-panel"
        style={{
          ...cardStyle,
          padding: '16px 20px',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {(['pending', 'approved', 'hidden'] as const).map((st) => {
            const label =
              st === 'pending'
                ? isRw ? 'Bitegereje' : 'Pending'
                : st === 'approved'
                ? isRw ? 'Byemejwe' : 'Approved'
                : isRw ? 'Bihishe' : 'Hidden';
            return (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setCurrentPage(1);
                }}
                className="btn btn-secondary btn-sm"
                style={{
                  fontSize: '0.78rem',
                  padding: '6px 12px',
                  borderColor: statusFilter === st ? '#0284c7' : undefined,
                  color: statusFilter === st ? (isDark ? '#38bdf8' : '#0284c7') : undefined,
                  fontWeight: statusFilter === st ? 700 : 600,
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', flex: '1 1 320px', justifyContent: 'flex-end' }}>
          <select
            className="input"
            value={articleFilter}
            onChange={(e) => {
              setArticleFilter(e.target.value);
              setCurrentPage(1);
            }}
            style={{ fontSize: '0.84rem', maxWidth: '280px', minWidth: '180px' }}
          >
            <option value="all">{isRw ? 'Inkuru Zose' : 'All Articles'}</option>
            {commentArticleOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.title}
              </option>
            ))}
          </select>

          <div style={{ position: 'relative', minWidth: '220px', flex: '0 1 280px' }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: '11px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: isDark ? '#94a3b8' : '#64748b',
                pointerEvents: 'none',
              }}
            />
            <input
              type="text"
              className="input"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder={isRw ? 'Shakisha izina, imeri, igitekerezo...' : 'Search author, email, comment...'}
              style={{ width: '100%', paddingLeft: '32px', paddingRight: searchQuery ? '28px' : '12px', fontSize: '0.84rem' }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCurrentPage(1);
                }}
                aria-label="Clear search"
                style={{
                  position: 'absolute',
                  right: '8px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: isDark ? '#94a3b8' : '#64748b',
                  padding: 0,
                  display: 'flex',
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Comments List */}
      <div className="glass-panel" style={cardStyle}>
        {paginatedComments.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 16px', color: isDark ? '#94a3b8' : '#64748b', fontSize: '0.9rem' }}>
            {isRw ? 'Nta bitekerezo bibonetse.' : 'No comments found matching your filters.'}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {paginatedComments.map((comment) => {
              const articleTitle = articleTitleMap.get(comment.articleId) || comment.articleId;
              return (
                <div
                  key={comment.id}
                  style={{
                    padding: '16px 18px',
                    borderRadius: '14px',
                    background: isDark ? 'rgba(15, 23, 42, 0.5)' : '#f8fafc',
                    border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '16px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ flex: '1 1 420px', minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                      <span style={{ fontSize: '0.9rem', fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a' }}>
                        {comment.authorName}
                      </span>
                      {comment.authorEmail && (
                        <span style={{ fontSize: '0.78rem', color: isDark ? '#94a3b8' : '#64748b' }}>
                          ({comment.authorEmail})
                        </span>
                      )}
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '999px',
                          background:
                            comment.status === 'approved'
                              ? 'rgba(5, 150, 105, 0.12)'
                              : comment.status === 'hidden'
                              ? 'rgba(100, 116, 139, 0.15)'
                              : 'rgba(2, 132, 199, 0.12)',
                          color:
                            comment.status === 'approved'
                              ? isDark ? '#34d399' : '#059669'
                              : comment.status === 'hidden'
                              ? isDark ? '#94a3b8' : '#64748b'
                              : isDark ? '#38bdf8' : '#0284c7',
                        }}
                      >
                        {comment.status.toUpperCase()}
                      </span>
                      <span style={{ fontSize: '0.74rem', color: isDark ? '#64748b' : '#94a3b8' }}>
                        {comment.createdAt}
                      </span>
                    </div>

                    <div style={{ marginBottom: '8px' }}>
                      <a
                        href={`/newsroom/${encodeURIComponent(comment.articleId)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          fontSize: '0.78rem',
                          color: isDark ? '#38bdf8' : '#0284c7',
                          fontWeight: 600,
                          textDecoration: 'none',
                        }}
                      >
                        <span>{articleTitle}</span>
                        <ExternalLink size={12} />
                      </a>
                    </div>

                    <p style={{ margin: 0, fontSize: '0.88rem', color: isDark ? '#cbd5e1' : '#334155', lineHeight: 1.55, whiteSpace: 'pre-line' }}>
                      {comment.content}
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexShrink: 0 }}>
                    {comment.status !== 'approved' && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleUpdateStatus(comment.id, 'approved')}
                        title={isRw ? 'Emeza' : 'Approve'}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#059669', borderColor: 'rgba(5, 150, 105, 0.3)' }}
                      >
                        <Check size={14} />
                        <span>{isRw ? 'Emeza' : 'Approve'}</span>
                      </button>
                    )}
                    {comment.status !== 'hidden' && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleUpdateStatus(comment.id, 'hidden')}
                        title={isRw ? 'Hisha' : 'Hide'}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                      >
                        <EyeOff size={14} />
                        <span>{isRw ? 'Hisha' : 'Hide'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleDelete(comment.id)}
                      title={isRw ? 'Siba' : 'Delete'}
                      style={{ color: '#ef4444', padding: '6px 9px' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: '18px',
              paddingTop: '16px',
              borderTop: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0',
              fontSize: '0.82rem',
              color: isDark ? '#94a3b8' : '#64748b',
            }}
          >
            <span>
              {isRw ? `Paji ${safePage} kuri ${totalPages}` : `Page ${safePage} of ${totalPages}`}
            </span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              >
                {isRw ? 'Ibanjirije' : 'Previous'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              >
                {isRw ? 'Ikurikira' : 'Next'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

