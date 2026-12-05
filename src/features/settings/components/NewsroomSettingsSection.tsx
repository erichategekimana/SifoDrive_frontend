import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Newspaper,
  Plus,
  Search,
  Pin,
  Eye,
  Edit2,
  Trash2,
  Calendar,
  User,
  RotateCcw,
  X,
  AlertCircle,
  SlidersHorizontal,
  Upload,
  Tag,
  Image as ImageIcon,
  Video,
  MessageSquare,
} from 'lucide-react';
import type {
  PlatformEnvironmentConfig,
  PublicNewsroomConfig,
  NewsArticle,
  NewsArticleCategory,
  NewsCategoryItem,
  NewsArticleMediaItem,
  NewsArticleComment,
} from '../types';
import {
  DEFAULT_PUBLIC_NEWSROOM,
  DEFAULT_NEWSROOM_ARTICLES,
  DEFAULT_NEWSROOM_CATEGORIES,
} from '../hooks/useAdminSettingsData';
import {
  validateAndConvertImage,
  uploadSchoolMedia,
} from '../utils/schoolProgramMediaHelper';
import { persistPlatformConfigToLocal } from '../../../utils/platformConfigStore';
import { useTranslation } from '../../../context/I18nContext';
import { useTheme } from '../../../context/ThemeContext';
import { useToast } from '../../../context/ToastContext';
import { LogoCropModal } from './LogoCropModal';
import { useAuth } from '../../../context/AuthContext';

interface NewsroomSettingsSectionProps {
  platformConfig: PlatformEnvironmentConfig;
  setPlatformConfig: React.Dispatch<React.SetStateAction<PlatformEnvironmentConfig>>;
  onUpdateNewsroom?: (updates: Partial<PublicNewsroomConfig>) => void;
}

export const NewsroomSettingsSection: React.FC<NewsroomSettingsSectionProps> = ({
  platformConfig,
  setPlatformConfig,
  onUpdateNewsroom,
}) => {
  const { language } = useTranslation();
  const { theme } = useTheme();
  const { showToast } = useToast();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isDark = theme === 'dark';
  const isRw = language === 'rw';

  const currentNewsroom: PublicNewsroomConfig = useMemo(() => {
    const incoming = platformConfig.publicNewsroom;
    return {
      ...DEFAULT_PUBLIC_NEWSROOM,
      ...(incoming || {}),
      newsletterTitle: {
        ...DEFAULT_PUBLIC_NEWSROOM.newsletterTitle!,
        ...(incoming?.newsletterTitle || {}),
      },
      newsletterSubtitle: {
        ...DEFAULT_PUBLIC_NEWSROOM.newsletterSubtitle!,
        ...(incoming?.newsletterSubtitle || {}),
      },
      newsletterPlaceholder: {
        ...DEFAULT_PUBLIC_NEWSROOM.newsletterPlaceholder!,
        ...(incoming?.newsletterPlaceholder || {}),
      },
      newsletterButtonText: {
        ...DEFAULT_PUBLIC_NEWSROOM.newsletterButtonText!,
        ...(incoming?.newsletterButtonText || {}),
      },
      newsletterSuccessText: {
        ...DEFAULT_PUBLIC_NEWSROOM.newsletterSuccessText!,
        ...(incoming?.newsletterSuccessText || {}),
      },
      newsletterEnabled: incoming?.newsletterEnabled !== false,
      categories:
        incoming?.categories && Array.isArray(incoming.categories) && incoming.categories.length > 0
          ? incoming.categories
          : DEFAULT_NEWSROOM_CATEGORIES,
      articles:
        incoming?.articles && Array.isArray(incoming.articles) && incoming.articles.length > 0
          ? incoming.articles
          : DEFAULT_NEWSROOM_ARTICLES,
      comments: Array.isArray(incoming?.comments) ? incoming.comments : [],
    };
  }, [platformConfig.publicNewsroom]);

  const categories: NewsCategoryItem[] = currentNewsroom.categories || DEFAULT_NEWSROOM_CATEGORIES;
  const defaultCategoryId = categories[0]?.id || 'press_release';
  const articles = currentNewsroom.articles || [];
  const comments: NewsArticleComment[] = currentNewsroom.comments || [];
  const pendingCommentsCount = comments.filter((c) => c.status === 'pending').length;

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'published' | 'draft' | 'featured'>('all');
  const [showPageSettings, setShowPageSettings] = useState(false);
  const [showCategoriesPanel, setShowCategoriesPanel] = useState(false);
  const [newCatEn, setNewCatEn] = useState('');
  const [newCatRw, setNewCatRw] = useState('');

  // Modal State
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingArticleId] = useState<string | null>(null);
  const [previewArticle, setPreviewArticle] = useState<NewsArticle | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [editorLangTab, setEditorLangTab] = useState<'en' | 'rw'>('en');
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [isCropModalOpen, setIsCropModalOpen] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [cropFilename, setCropFilename] = useState<string>('');
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [mediaTypeInput, setMediaTypeInput] = useState<'image' | 'video'>('image');
  const [mediaUrlInput, setMediaUrlInput] = useState('');
  const [mediaCaptionInput, setMediaCaptionInput] = useState('');

  // Article Form State
  const [formState, setFormState] = useState<Partial<NewsArticle>>({
    category: defaultCategoryId,
    badge: { en: 'Statutory Bulletin', rw: "Amatangazo y'Amategeko" },
    title: { en: '', rw: '' },
    summary: { en: '', rw: '' },
    content: { en: '', rw: '' },
    date: new Date().toISOString().split('T')[0],
    readTime: '4 min read',
    isFeatured: false,
    isPublished: true,
    author: user?.fullName || 'Training Administration',
    coverImageUrl: '',
  });

  const persistNewsroomPatch = (patch: Partial<PublicNewsroomConfig>, toastMsg?: string) => {
    const nextNewsroom: PublicNewsroomConfig = {
      ...currentNewsroom,
      ...patch,
    };
    const nextConfig: PlatformEnvironmentConfig = {
      ...platformConfig,
      publicNewsroom: nextNewsroom,
    };
    setPlatformConfig(nextConfig);
    if (onUpdateNewsroom) {
      onUpdateNewsroom(nextNewsroom);
    }
    try {
      persistPlatformConfigToLocal(nextConfig);
      window.dispatchEvent(new CustomEvent('sifo_platform_config_updated', { detail: nextConfig }));
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const ch = new BroadcastChannel('sifo_platform_sync');
        ch.postMessage({ publicNewsroom: nextNewsroom });
        ch.close();
      }
      fetch('/platform-settings-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextConfig),
      }).catch(() => {});
    } catch (e) {
      console.warn('Failed to persist newsroom settings', e);
    }
    if (toastMsg) {
      showToast(toastMsg, 'success');
    }
  };

  const saveNewsroomConfig = (updatedArticles: NewsArticle[], toastMsg?: string) => {
    persistNewsroomPatch({ articles: updatedArticles }, toastMsg);
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const en = newCatEn.trim();
    const rw = newCatRw.trim() || en;
    if (!en) {
      showToast(isRw ? "Shyiramo izina ry'icyiciro" : 'Enter a category name', 'error');
      return;
    }
    const baseId = en.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'category';
    let id = baseId;
    let counter = 2;
    while (categories.some((c) => c.id === id)) {
      id = `${baseId}_${counter++}`;
    }
    const nextCategories = [...categories, { id, label: { en, rw } }];
    persistNewsroomPatch({ categories: nextCategories }, isRw ? 'Icyiciro cyongeweho' : 'Category added');
    setNewCatEn('');
    setNewCatRw('');
  };

  const handleUpdateCategoryLabel = (id: string, lang: 'en' | 'rw', value: string) => {
    const nextCategories = categories.map((cat) =>
      cat.id === id ? { ...cat, label: { ...cat.label, [lang]: value } } : cat
    );
    persistNewsroomPatch({ categories: nextCategories });
  };

  const handleRemoveCategory = (id: string) => {
    if (categories.length <= 1) {
      showToast(isRw ? 'Hagomba gusigara nibura icyiciro kimwe' : 'At least one category is required', 'error');
      return;
    }
    const nextCategories = categories.filter((cat) => cat.id !== id);
    const fallbackId = nextCategories[0].id;
    const updatedArticles = articles.map((art) =>
      art.category === id ? { ...art, category: fallbackId } : art
    );
    if (selectedCategory === id) {
      setSelectedCategory('all');
    }
    persistNewsroomPatch(
      { categories: nextCategories, articles: updatedArticles },
      isRw ? 'Icyiciro cyasibwe' : 'Category removed'
    );
  };

  const handleOpenCreateModal = () => {
    navigate('/admin/newsroom/new');
  };

  const handleOpenEditModal = (article: NewsArticle) => {
    navigate(`/admin/newsroom/edit/${encodeURIComponent(article.id)}`);
  };

  const handleCoverImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploadingCover(true);
      const processed = await validateAndConvertImage(file, 1600, 0.85);
      setCropImageSrc(processed.dataUrl);
      setCropFilename(processed.filename);
      setIsCropModalOpen(true);
    } catch (err: any) {
      showToast(err?.message || 'Failed to load image', 'error');
    } finally {
      setIsUploadingCover(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleThumbnailCropComplete = async (croppedDataUrl: string) => {
    try {
      setIsUploadingCover(true);
      const uploadedUrl = await uploadSchoolMedia(cropFilename || 'thumbnail.png', croppedDataUrl);
      setFormState((prev) => ({ ...prev, coverImageUrl: uploadedUrl }));
      showToast(isRw ? 'Ifoto yashyizweho' : 'Thumbnail cropped and uploaded', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to upload cropped thumbnail', 'error');
    } finally {
      setIsUploadingCover(false);
      setCropImageSrc(null);
    }
  };

  const handleUploadArticleMediaImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingMedia(true);
    try {
      const result = await validateAndConvertImage(file);
      const uploadedUrl = await uploadSchoolMedia(result.filename, result.dataUrl);
      const newItem: NewsArticleMediaItem = {
        id: `media-${Date.now()}`,
        type: 'image',
        url: uploadedUrl,
        caption: '',
      };
      setFormState((prev) => ({
        ...prev,
        media: [...(prev.media || []), newItem],
      }));
      showToast(isRw ? 'Ifoto yongeweho' : 'Image attached', 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to upload image';
      showToast(msg, 'error');
    } finally {
      setIsUploadingMedia(false);
      e.target.value = '';
    }
  };

  const handleAddMediaUrl = () => {
    const url = mediaUrlInput.trim();
    if (!url) {
      showToast(isRw ? 'Shyiramo URL ya media' : 'Enter an image or video URL', 'error');
      return;
    }
    const newItem: NewsArticleMediaItem = {
      id: `media-${Date.now()}`,
      type: mediaTypeInput,
      url,
      caption: mediaCaptionInput.trim(),
    };
    setFormState((prev) => ({
      ...prev,
      media: [...(prev.media || []), newItem],
    }));
    setMediaUrlInput('');
    setMediaCaptionInput('');
  };

  const handleRemoveMediaItem = (id: string) => {
    setFormState((prev) => ({
      ...prev,
      media: (prev.media || []).filter((m) => m.id !== id),
    }));
  };

  const handleUpdateMediaCaption = (id: string, caption: string) => {
    setFormState((prev) => ({
      ...prev,
      media: (prev.media || []).map((m) => (m.id === id ? { ...m, caption } : m)),
    }));
  };

  const handleSaveArticle = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formState.title?.en?.trim() && !formState.title?.rw?.trim()) {
      showToast(isRw ? "Shyiramo umutwe w'inkuru" : 'Article title is required', 'error');
      return;
    }

    const titleEn = formState.title?.en?.trim() || formState.title?.rw?.trim() || 'Untitled Article';
    const titleRw = formState.title?.rw?.trim() || formState.title?.en?.trim() || 'Inkuru Itagira Umutwe';

    const summaryEn = formState.summary?.en?.trim() || formState.summary?.rw?.trim() || '';
    const summaryRw = formState.summary?.rw?.trim() || formState.summary?.en?.trim() || '';

    const contentEn = formState.content?.en?.trim() || summaryEn;
    const contentRw = formState.content?.rw?.trim() || summaryRw;

    const badgeEn = formState.badge?.en?.trim() || 'Official Bulletin';
    const badgeRw = formState.badge?.rw?.trim() || "Itangazo ry'Ubutegetsi";

    const makePinned = !!formState.isFeatured;

    const articleData: NewsArticle = {
      id: editingArticleId || `news-${Date.now()}`,
      category: (formState.category as NewsArticleCategory) || defaultCategoryId,
      badge: { en: badgeEn, rw: badgeRw },
      title: { en: titleEn, rw: titleRw },
      summary: { en: summaryEn, rw: summaryRw },
      content: { en: contentEn, rw: contentRw },
      date: formState.date || new Date().toISOString().split('T')[0],
      readTime: formState.readTime || '4 min read',
      isFeatured: makePinned,
      isPublished: makePinned ? true : formState.isPublished !== false,
      author: formState.author || 'Training Administration',
      coverImageUrl: formState.coverImageUrl?.trim() || '',
      media: formState.media || [],
    };

    let updatedArticles = editingArticleId
      ? articles.map((a) => (a.id === editingArticleId ? articleData : a))
      : [articleData, ...articles];

    // If this article was pinned as Top Headline, unpin all other articles
    if (makePinned) {
      updatedArticles = updatedArticles.map((a) => ({
        ...a,
        isFeatured: a.id === articleData.id,
      }));
    }

    saveNewsroomConfig(
      updatedArticles,
      isRw
        ? editingArticleId
          ? 'Inkuru yavuguruwe'
          : 'Inkuru nshya yashyizweho'
        : editingArticleId
        ? 'Article updated'
        : 'Article published'
    );

    setIsEditorOpen(false);
  };

  const handleTogglePublished = (id: string) => {
    const target = articles.find((a) => a.id === id);
    if (!target) return;
    const nextStatus = !(target.isPublished !== false);
    const updated = articles.map((a) =>
      a.id === id
        ? { ...a, isPublished: nextStatus, isFeatured: nextStatus ? a.isFeatured : false }
        : a
    );
    saveNewsroomConfig(
      updated,
      isRw
        ? nextStatus ? 'Inkuru yashyizwe ahabona' : 'Inkuru yahishwe'
        : nextStatus ? 'Article published' : 'Moved to drafts'
    );
  };

  // Pin a single article as the Top Headline on the Newsroom page
  const handlePinAsHeadline = (id: string) => {
    const target = articles.find((a) => a.id === id);
    if (!target) return;
    const isAlreadyPinned = Boolean(target.isFeatured);

    const updated = articles.map((a) => {
      if (a.id === id) {
        return {
          ...a,
          isFeatured: !isAlreadyPinned,
          isPublished: true, // Pinned headline must be published
        };
      }
      return {
        ...a,
        isFeatured: false, // Exclusive single headline
      };
    });

    saveNewsroomConfig(
      updated,
      isRw
        ? !isAlreadyPinned
          ? 'Yashyizwe nk\'Inkuru Nyamukuru (Top Headline)'
          : 'Yakuwe ku mutwe wa Newsroom'
        : !isAlreadyPinned
        ? 'Pinned as Top Headline on Newsroom'
        : 'Unpinned from Top Headline'
    );
  };

  const handleDeleteArticle = (id: string) => {
    const updated = articles.filter((a) => a.id !== id);
    saveNewsroomConfig(updated, isRw ? 'Inkuru yasibwe' : 'Article deleted');
    setDeleteConfirmId(null);
  };

  const handleResetDefaults = () => {
    persistNewsroomPatch(DEFAULT_PUBLIC_NEWSROOM, isRw ? 'Byasubijwe ku ibanze' : 'Reset to defaults');
  };

  // Identify the active Top Headline article (matches public page logic)
  const activeHeadlineId = useMemo(() => {
    const published = articles.filter((a) => a.isPublished !== false);
    const pinned = published.find((a) => a.isFeatured);
    return pinned ? pinned.id : published[0]?.id || null;
  }, [articles]);

  const filteredArticles = useMemo(() => {
    return articles.filter((art) => {
      if (selectedCategory !== 'all' && art.category !== selectedCategory) return false;
      if (selectedStatus === 'published' && art.isPublished === false) return false;
      if (selectedStatus === 'draft' && art.isPublished !== false) return false;
      if (selectedStatus === 'featured' && art.id !== activeHeadlineId) return false;

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const titleMatch =
          (art.title.en?.toLowerCase() || '').includes(query) ||
          (art.title.rw?.toLowerCase() || '').includes(query);
        const summaryMatch =
          (art.summary.en?.toLowerCase() || '').includes(query) ||
          (art.summary.rw?.toLowerCase() || '').includes(query);
        const authorMatch = (art.author?.toLowerCase() || '').includes(query);
        const badgeMatch =
          (art.badge.en?.toLowerCase() || '').includes(query) ||
          (art.badge.rw?.toLowerCase() || '').includes(query);
        return titleMatch || summaryMatch || authorMatch || badgeMatch;
      }
      return true;
    });
  }, [articles, selectedCategory, selectedStatus, searchQuery, activeHeadlineId]);

  const totalCount = articles.length;
  const publishedCount = articles.filter((a) => a.isPublished !== false).length;
  const draftCount = articles.filter((a) => a.isPublished === false).length;

  const categoryOptions = [
    { id: 'all', label: isRw ? 'Ibyiciro Byose' : 'All Categories' },
    ...categories.map((cat) => ({
      id: cat.id,
      label: isRw ? cat.label.rw || cat.label.en : cat.label.en || cat.label.rw,
    })),
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* ── TOP HEADER & METRICS ── */}
      <div
        className="glass-panel"
        style={{
          padding: '22px 24px',
          borderRadius: '16px',
          border: isDark ? '1px solid var(--border-subtle)' : '1px solid #e2e8f0',
          background: isDark ? 'rgba(255, 255, 255, 0.02)' : '#ffffff',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: 'rgba(2, 132, 199, 0.12)',
                border: '1px solid rgba(2, 132, 199, 0.25)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#0284c7',
              }}
            >
              <Newspaper size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a' }}>
                {isRw ? "Amakuru n'Amatangazo" : 'Newsroom'}
              </h3>
              <div style={{ fontSize: '0.78rem', color: isDark ? '#94a3b8' : '#64748b', marginTop: '2px' }}>
                {isRw
                  ? `${publishedCount} ziri ahabona • ${draftCount} zibitse`
                  : `${publishedCount} published • ${draftCount} drafts`}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => navigate('/admin/newsroom/comments')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <MessageSquare size={14} />
              <span>{isRw ? 'Ibitekerezo' : 'Comments'}</span>
              {pendingCommentsCount > 0 && (
                <span
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    padding: '1px 6px',
                    borderRadius: '999px',
                    background: '#0284c7',
                    color: '#ffffff',
                  }}
                >
                  {pendingCommentsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowCategoriesPanel((prev) => !prev)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                borderColor: showCategoriesPanel ? '#0284c7' : undefined,
                color: showCategoriesPanel ? (isDark ? '#38bdf8' : '#0284c7') : undefined,
              }}
            >
              <Tag size={14} />
              <span>{isRw ? 'Ibyiciro' : 'Categories'}</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowPageSettings((prev) => !prev)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                borderColor: showPageSettings ? '#0284c7' : undefined,
                color: showPageSettings ? (isDark ? '#38bdf8' : '#0284c7') : undefined,
              }}
            >
              <SlidersHorizontal size={14} />
              <span>{isRw ? 'Imiterere ya Paji' : 'Page Settings'}</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleResetDefaults}
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <RotateCcw size={14} />
              <span>{isRw ? 'Subiza ku Ibanze' : 'Reset'}</span>
            </button>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleOpenCreateModal}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#0284c7', borderColor: '#0284c7' }}
            >
              <Plus size={16} />
              <span>{isRw ? 'Inkuru Nshya' : 'New Article'}</span>
            </button>
          </div>
        </div>

        {/* Collapsible Categories Manager */}
        {showCategoriesPanel && (
          <div
            style={{
              marginTop: '20px',
              paddingTop: '20px',
              borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'}`,
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a' }}>
              {isRw ? 'Ibyiciro bya Newsroom' : 'Newsroom Categories'}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr auto',
                    gap: '8px',
                    alignItems: 'center',
                  }}
                >
                  <input
                    type="text"
                    className="input"
                    value={cat.label.en}
                    onChange={(e) => handleUpdateCategoryLabel(cat.id, 'en', e.target.value)}
                    placeholder="English label"
                    style={{ fontSize: '0.82rem' }}
                  />
                  <input
                    type="text"
                    className="input"
                    value={cat.label.rw}
                    onChange={(e) => handleUpdateCategoryLabel(cat.id, 'rw', e.target.value)}
                    placeholder="Kinyarwanda label"
                    style={{ fontSize: '0.82rem' }}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleRemoveCategory(cat.id)}
                    title={isRw ? 'Siba icyiciro' : 'Remove category'}
                    style={{
                      padding: '6px 10px',
                      color: isDark ? '#f87171' : '#dc2626',
                      borderColor: isDark ? 'rgba(248,113,113,0.3)' : 'rgba(220,38,38,0.25)',
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddCategory}
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr auto',
                gap: '8px',
                alignItems: 'center',
                paddingTop: '8px',
                borderTop: `1px dashed ${isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'}`,
              }}
            >
              <input
                type="text"
                className="input"
                value={newCatEn}
                onChange={(e) => setNewCatEn(e.target.value)}
                placeholder={isRw ? 'Izina rishya (EN)' : 'New category (EN)'}
                style={{ fontSize: '0.82rem' }}
              />
              <input
                type="text"
                className="input"
                value={newCatRw}
                onChange={(e) => setNewCatRw(e.target.value)}
                placeholder={isRw ? 'Izina rishya (RW)' : 'New category (RW)'}
                style={{ fontSize: '0.82rem' }}
              />
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  background: '#0284c7',
                  borderColor: '#0284c7',
                  whiteSpace: 'nowrap',
                }}
              >
                <Plus size={14} />
                <span>{isRw ? 'Ongeraho' : 'Add'}</span>
              </button>
            </form>
          </div>
        )}

        {/* Collapsible Newsletter Settings */}
        {showPageSettings && (
          <div
            style={{
              marginTop: '20px',
              paddingTop: '20px',
              borderTop: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '16px',
              alignItems: 'center',
            }}
          >
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                Newsletter Title (EN / RW)
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  className="input"
                  value={currentNewsroom.newsletterTitle?.en || ''}
                  onChange={(e) =>
                    persistNewsroomPatch({
                      newsletterTitle: { ...currentNewsroom.newsletterTitle!, en: e.target.value },
                    })
                  }
                  placeholder="English title"
                  style={{ width: '100%', fontSize: '0.82rem' }}
                />
                <input
                  type="text"
                  className="input"
                  value={currentNewsroom.newsletterTitle?.rw || ''}
                  onChange={(e) =>
                    persistNewsroomPatch({
                      newsletterTitle: { ...currentNewsroom.newsletterTitle!, rw: e.target.value },
                    })
                  }
                  placeholder="Kinyarwanda title"
                  style={{ width: '100%', fontSize: '0.82rem' }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                Newsletter Subtitle (EN / RW)
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  className="input"
                  value={currentNewsroom.newsletterSubtitle?.en || ''}
                  onChange={(e) =>
                    persistNewsroomPatch({
                      newsletterSubtitle: { ...currentNewsroom.newsletterSubtitle!, en: e.target.value },
                    })
                  }
                  placeholder="English subtitle"
                  style={{ width: '100%', fontSize: '0.82rem' }}
                />
                <input
                  type="text"
                  className="input"
                  value={currentNewsroom.newsletterSubtitle?.rw || ''}
                  onChange={(e) =>
                    persistNewsroomPatch({
                      newsletterSubtitle: { ...currentNewsroom.newsletterSubtitle!, rw: e.target.value },
                    })
                  }
                  placeholder="Kinyarwanda subtitle"
                  style={{ width: '100%', fontSize: '0.82rem' }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                Email Placeholder (EN / RW)
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  className="input"
                  value={currentNewsroom.newsletterPlaceholder?.en || ''}
                  onChange={(e) =>
                    persistNewsroomPatch({
                      newsletterPlaceholder: { ...currentNewsroom.newsletterPlaceholder!, en: e.target.value },
                    })
                  }
                  placeholder="English placeholder"
                  style={{ width: '100%', fontSize: '0.82rem' }}
                />
                <input
                  type="text"
                  className="input"
                  value={currentNewsroom.newsletterPlaceholder?.rw || ''}
                  onChange={(e) =>
                    persistNewsroomPatch({
                      newsletterPlaceholder: { ...currentNewsroom.newsletterPlaceholder!, rw: e.target.value },
                    })
                  }
                  placeholder="Kinyarwanda placeholder"
                  style={{ width: '100%', fontSize: '0.82rem' }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                Button Text (EN / RW)
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  className="input"
                  value={currentNewsroom.newsletterButtonText?.en || ''}
                  onChange={(e) =>
                    persistNewsroomPatch({
                      newsletterButtonText: { ...currentNewsroom.newsletterButtonText!, en: e.target.value },
                    })
                  }
                  placeholder="English button text"
                  style={{ width: '100%', fontSize: '0.82rem' }}
                />
                <input
                  type="text"
                  className="input"
                  value={currentNewsroom.newsletterButtonText?.rw || ''}
                  onChange={(e) =>
                    persistNewsroomPatch({
                      newsletterButtonText: { ...currentNewsroom.newsletterButtonText!, rw: e.target.value },
                    })
                  }
                  placeholder="Kinyarwanda button text"
                  style={{ width: '100%', fontSize: '0.82rem' }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                Subscribed Message (EN / RW)
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  className="input"
                  value={currentNewsroom.newsletterSuccessText?.en || ''}
                  onChange={(e) =>
                    persistNewsroomPatch({
                      newsletterSuccessText: { ...currentNewsroom.newsletterSuccessText!, en: e.target.value },
                    })
                  }
                  placeholder="English confirmation"
                  style={{ width: '100%', fontSize: '0.82rem' }}
                />
                <input
                  type="text"
                  className="input"
                  value={currentNewsroom.newsletterSuccessText?.rw || ''}
                  onChange={(e) =>
                    persistNewsroomPatch({
                      newsletterSuccessText: { ...currentNewsroom.newsletterSuccessText!, rw: e.target.value },
                    })
                  }
                  placeholder="Kinyarwanda confirmation"
                  style={{ width: '100%', fontSize: '0.82rem' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', paddingTop: '16px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a' }}>
                <input
                  type="checkbox"
                  checked={currentNewsroom.newsletterEnabled !== false}
                  onChange={(e) => persistNewsroomPatch({ newsletterEnabled: e.target.checked })}
                  style={{ accentColor: '#0284c7' }}
                />
                <span>{isRw ? 'Erekana agasanduku ka Imeri (Newsletter)' : 'Show Newsletter Box on Public Page'}</span>
              </label>
            </div>
          </div>
        )}
      </div>

      {/* ── SEARCH & FILTER BAR ── */}
      <div
        className="glass-panel"
        style={{
          padding: '14px 18px',
          borderRadius: '14px',
          border: isDark ? '1px solid var(--border-subtle)' : '1px solid #e2e8f0',
          background: isDark ? 'rgba(255, 255, 255, 0.02)' : '#ffffff',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: '400px' }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: isDark ? '#64748b' : '#94a3b8',
            }}
          />
          <input
            type="text"
            className="input"
            placeholder={isRw ? 'Shakisha inkuru...' : 'Search articles...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ paddingLeft: '36px', width: '100%', fontSize: '0.84rem' }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <select
            className="input"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            style={{ fontSize: '0.82rem', padding: '7px 12px', minWidth: '150px' }}
          >
            {categoryOptions.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>

          <div
            style={{
              display: 'flex',
              background: isDark ? 'rgba(15, 23, 42, 0.6)' : '#f1f5f9',
              padding: '3px',
              borderRadius: '10px',
              gap: '4px',
            }}
          >
            {(
              [
                { id: 'all', label: isRw ? `Byose (${totalCount})` : `All (${totalCount})` },
                { id: 'published', label: isRw ? 'Ahabona' : 'Published' },
                { id: 'draft', label: isRw ? 'Zibitse' : 'Drafts' },
                { id: 'featured', label: isRw ? 'Inkuru Nyamukuru' : 'Top Headline' },
              ] as const
            ).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setSelectedStatus(st.id)}
                style={{
                  padding: '5px 12px',
                  borderRadius: '7px',
                  fontSize: '0.78rem',
                  fontWeight: selectedStatus === st.id ? 700 : 500,
                  border: 'none',
                  cursor: 'pointer',
                  background: selectedStatus === st.id ? '#0284c7' : 'transparent',
                  color: selectedStatus === st.id ? '#ffffff' : isDark ? '#94a3b8' : '#64748b',
                }}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── ARTICLES LIST ── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {filteredArticles.length === 0 ? (
          <div
            className="glass-panel"
            style={{
              padding: '44px 24px',
              textAlign: 'center',
              borderRadius: '16px',
              border: isDark ? '1px solid var(--border-subtle)' : '1px solid #e2e8f0',
              background: isDark ? 'rgba(255, 255, 255, 0.01)' : '#f8fafc',
            }}
          >
            <Newspaper size={34} color={isDark ? '#64748b' : '#94a3b8'} style={{ margin: '0 auto 10px auto' }} />
            <h4 style={{ margin: '0 0 6px 0', fontSize: '0.98rem', fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a' }}>
              {isRw ? 'Nta nkuru zabonetse' : 'No articles found'}
            </h4>
          </div>
        ) : (
          filteredArticles.map((art) => {
            const isPub = art.isPublished !== false;
            const isTopHeadline = art.id === activeHeadlineId;

            return (
              <div
                key={art.id}
                className="glass-panel"
                style={{
                  padding: '18px 20px',
                  borderRadius: '14px',
                  border: isTopHeadline
                    ? '1px solid rgba(5, 150, 105, 0.45)'
                    : isDark
                    ? '1px solid rgba(255, 255, 255, 0.08)'
                    : '1px solid #e2e8f0',
                  background: isDark ? 'rgba(30, 41, 59, 0.45)' : '#ffffff',
                  opacity: isPub ? 1 : 0.72,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '16px',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: '1 1 420px', minWidth: 0 }}>
                  {art.coverImageUrl && (
                    <img
                      src={art.coverImageUrl}
                      alt=""
                      style={{
                        width: '72px',
                        height: '52px',
                        objectFit: 'cover',
                        borderRadius: '8px',
                        flexShrink: 0,
                      }}
                    />
                  )}

                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                      {isTopHeadline && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '0.68rem',
                            fontWeight: 800,
                            padding: '2px 8px',
                            borderRadius: '999px',
                            background: 'rgba(5, 150, 105, 0.14)',
                            color: isDark ? '#34d399' : '#059669',
                            border: '1px solid rgba(5, 150, 105, 0.3)',
                          }}
                        >
                          <Pin size={11} />
                          <span>{isRw ? 'INKURU NYAMUKURU' : 'TOP HEADLINE'}</span>
                        </span>
                      )}

                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          padding: '2px 9px',
                          borderRadius: '999px',
                          background: 'rgba(2, 132, 199, 0.1)',
                          color: isDark ? '#38bdf8' : '#0284c7',
                          border: '1px solid rgba(2, 132, 199, 0.22)',
                        }}
                      >
                        {isRw ? art.badge.rw : art.badge.en}
                      </span>

                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '999px',
                          background: isPub ? 'rgba(5, 150, 105, 0.1)' : 'rgba(100, 116, 139, 0.15)',
                          color: isPub ? (isDark ? '#34d399' : '#059669') : '#94a3b8',
                        }}
                      >
                        {isPub ? (isRw ? 'AHABONA' : 'PUBLISHED') : isRw ? 'YIBITSE' : 'DRAFT'}
                      </span>

                      <span style={{ fontSize: '0.75rem', color: isDark ? '#94a3b8' : '#64748b' }}>
                        {art.date}
                      </span>
                    </div>

                    <h4 style={{ margin: '0 0 4px 0', fontSize: '0.98rem', fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a', lineHeight: 1.35 }}>
                      {isRw ? art.title.rw : art.title.en}
                    </h4>

                    <p style={{ margin: 0, fontSize: '0.82rem', color: isDark ? '#94a3b8' : '#475569', lineHeight: 1.5 }}>
                      {isRw ? art.summary.rw : art.summary.en}
                    </p>
                  </div>
                </div>

                {/* Action Controls */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                  <button
                    type="button"
                    onClick={() => handlePinAsHeadline(art.id)}
                    className="btn btn-secondary btn-sm"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontSize: '0.74rem',
                      padding: '5px 10px',
                      color: isTopHeadline ? (isDark ? '#34d399' : '#059669') : undefined,
                      borderColor: isTopHeadline ? 'rgba(5, 150, 105, 0.45)' : undefined,
                      background: isTopHeadline ? 'rgba(5, 150, 105, 0.1)' : undefined,
                    }}
                  >
                    <Pin size={13} />
                    <span>
                      {isTopHeadline
                        ? isRw ? 'Ni Nyamukuru' : 'Pinned Headline'
                        : isRw ? 'Gira Nyamukuru' : 'Pin as Headline'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleTogglePublished(art.id)}
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '0.74rem', padding: '5px 10px' }}
                  >
                    {isPub ? (isRw ? 'Hisha' : 'Unpublish') : isRw ? 'Shyira Ahabona' : 'Publish'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setPreviewArticle(art)}
                    className="btn btn-secondary btn-sm"
                    title={isRw ? 'Reba' : 'Preview'}
                    style={{ padding: '5px 8px' }}
                  >
                    <Eye size={14} />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(art)}
                    className="btn btn-secondary btn-sm"
                    title={isRw ? 'Hindura' : 'Edit'}
                    style={{ padding: '5px 8px', color: '#0284c7' }}
                  >
                    <Edit2 size={14} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteConfirmId(art.id)}
                    className="btn btn-secondary btn-sm"
                    title={isRw ? 'Siba' : 'Delete'}
                    style={{ padding: '5px 8px', color: '#ef4444' }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ── ARTICLE EDITOR MODAL (CREATE / EDIT) ── */}
      {isEditorOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(0, 0, 0, 0.8)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
          onClick={() => setIsEditorOpen(false)}
        >
          <div
            className="glass-panel"
            style={{
              width: '100%',
              maxWidth: '800px',
              maxHeight: '92vh',
              overflowY: 'auto',
              borderRadius: '20px',
              background: isDark ? '#0f172a' : '#ffffff',
              border: isDark ? '1px solid rgba(255, 255, 255, 0.15)' : '1px solid #e2e8f0',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.5)',
              padding: '28px',
              position: 'relative',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a' }}>
                {editingArticleId
                  ? isRw ? 'Vugurura Inkuru' : 'Edit Article'
                  : isRw ? 'Inkuru Nshya' : 'New Article'}
              </h3>

              <button
                type="button"
                onClick={() => setIsEditorOpen(false)}
                style={{
                  background: isDark ? 'rgba(255,255,255,0.08)' : '#f1f5f9',
                  border: 'none',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: isDark ? '#ffffff' : '#0f172a',
                }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveArticle} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Row 1: Category & Date */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                    {isRw ? 'Icyiciro' : 'Category'}
                  </label>
                  <select
                    className="input"
                    value={formState.category || defaultCategoryId}
                    onChange={(e) => setFormState({ ...formState, category: e.target.value as NewsArticleCategory })}
                    style={{ width: '100%', fontSize: '0.82rem' }}
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {isRw ? cat.label.rw || cat.label.en : cat.label.en || cat.label.rw}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                    {isRw ? 'Itariki' : 'Date'}
                  </label>
                  <input
                    type="date"
                    className="input"
                    value={formState.date || ''}
                    onChange={(e) => setFormState({ ...formState, date: e.target.value })}
                    style={{ width: '100%', fontSize: '0.82rem' }}
                  />
                </div>
              </div>

              {/* Row 2: Author, Cover Image & Toggles */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', alignItems: 'end' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                    {isRw ? 'Umwanditsi' : 'Author'}
                  </label>
                  <input
                    type="text"
                    className="input"
                    value={formState.author || ''}
                    onChange={(e) => setFormState({ ...formState, author: e.target.value })}
                    placeholder="Training Administration"
                    style={{ width: '100%', fontSize: '0.82rem' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                    {isRw ? 'Ifoto Ibanza (Thumbnail)' : 'Thumbnail / Cover Image'}
                  </label>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <label
                      className="btn btn-secondary btn-sm"
                      style={{
                        cursor: isUploadingCover ? 'wait' : 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        margin: 0,
                      }}
                    >
                      <Upload size={14} />
                      <span>
                        {isUploadingCover
                          ? '...'
                          : formState.coverImageUrl
                          ? isRw
                            ? 'Hindura Ifoto'
                            : 'Change & Crop'
                          : isRw
                          ? 'Shyiraho Ifoto'
                          : 'Upload & Crop'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleCoverImageUpload}
                        style={{ display: 'none' }}
                      />
                    </label>
                    {formState.coverImageUrl && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setFormState({ ...formState, coverImageUrl: '' })}
                        style={{ color: '#ef4444' }}
                      >
                        {isRw ? 'Siba Ifoto' : 'Remove'}
                      </button>
                    )}
                  </div>
                  {formState.coverImageUrl && (
                    <div
                      style={{
                        marginTop: '10px',
                        width: '100%',
                        maxWidth: '280px',
                        aspectRatio: '16 / 9',
                        borderRadius: '10px',
                        overflow: 'hidden',
                        border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid #cbd5e1',
                        background: isDark ? '#0f172a' : '#f1f5f9',
                      }}
                    >
                      <img
                        src={formState.coverImageUrl}
                        alt="Thumbnail preview"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '18px', paddingBottom: '8px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600, color: isDark ? '#ffffff' : '#0f172a' }}>
                    <input
                      type="checkbox"
                      checked={formState.isPublished !== false}
                      onChange={(e) => setFormState({ ...formState, isPublished: e.target.checked })}
                      style={{ accentColor: '#0284c7' }}
                    />
                    <span>{isRw ? 'Shyira Ahabona' : 'Published'}</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600, color: isDark ? '#ffffff' : '#0f172a' }}>
                    <input
                      type="checkbox"
                      checked={!!formState.isFeatured}
                      onChange={(e) => setFormState({ ...formState, isFeatured: e.target.checked })}
                      style={{ accentColor: '#059669' }}
                    />
                    <span>{isRw ? 'Gira Inkuru Nyamukuru' : 'Pin as Top Headline'}</span>
                  </label>
                </div>
              </div>

              {/* Article Media (Images & Videos) */}
              <div
                style={{
                  borderTop: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0',
                  paddingTop: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: isDark ? '#e2e8f0' : '#0f172a' }}>
                    {isRw ? 'Amafoto na Video mu Nkuru' : 'Article Media (Images & Videos)'}
                  </label>

                  <label
                    className="btn btn-secondary btn-sm"
                    style={{
                      cursor: isUploadingMedia ? 'wait' : 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      margin: 0,
                    }}
                  >
                    <Upload size={13} />
                    <span>{isUploadingMedia ? '...' : isRw ? 'Shyiraho Ifoto' : 'Upload Image'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadArticleMediaImage}
                      style={{ display: 'none' }}
                    />
                  </label>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr 1fr auto', gap: '8px', alignItems: 'center' }}>
                  <select
                    className="input"
                    value={mediaTypeInput}
                    onChange={(e) => setMediaTypeInput(e.target.value as 'image' | 'video')}
                    style={{ fontSize: '0.8rem' }}
                  >
                    <option value="image">{isRw ? 'Ifoto' : 'Image'}</option>
                    <option value="video">{isRw ? 'Video' : 'Video'}</option>
                  </select>
                  <input
                    type="url"
                    className="input"
                    value={mediaUrlInput}
                    onChange={(e) => setMediaUrlInput(e.target.value)}
                    placeholder={mediaTypeInput === 'video' ? 'https://youtube.com/... or .mp4' : 'https://...'}
                    style={{ fontSize: '0.8rem' }}
                  />
                  <input
                    type="text"
                    className="input"
                    value={mediaCaptionInput}
                    onChange={(e) => setMediaCaptionInput(e.target.value)}
                    placeholder={isRw ? 'Ibisobanuro (si ngombwa)' : 'Caption (optional)'}
                    style={{ fontSize: '0.8rem' }}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleAddMediaUrl}
                    style={{ whiteSpace: 'nowrap' }}
                  >
                    <Plus size={14} />
                  </button>
                </div>

                {(formState.media || []).length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {(formState.media || []).map((item) => (
                      <div
                        key={item.id}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'auto 1fr auto',
                          gap: '10px',
                          alignItems: 'center',
                          padding: '8px 10px',
                          borderRadius: '10px',
                          background: isDark ? 'rgba(15, 23, 42, 0.5)' : '#f8fafc',
                          border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#0284c7', fontSize: '0.75rem', fontWeight: 700 }}>
                          {item.type === 'video' ? <Video size={15} /> : <ImageIcon size={15} />}
                          <span>{item.type === 'video' ? 'VIDEO' : 'IMAGE'}</span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
                          <div style={{ fontSize: '0.75rem', color: isDark ? '#94a3b8' : '#64748b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.url}
                          </div>
                          <input
                            type="text"
                            className="input"
                            value={item.caption || ''}
                            onChange={(e) => handleUpdateMediaCaption(item.id, e.target.value)}
                            placeholder={isRw ? 'Ibisobanuro...' : 'Caption...'}
                            style={{ fontSize: '0.76rem', padding: '4px 8px' }}
                          />
                        </div>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleRemoveMediaItem(item.id)}
                          style={{ color: '#ef4444', padding: '6px 8px' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Language Tabs */}
              <div style={{ borderTop: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0', paddingTop: '14px' }}>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                  <button
                    type="button"
                    onClick={() => setEditorLangTab('en')}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                      fontWeight: editorLangTab === 'en' ? 700 : 500,
                      cursor: 'pointer',
                      border: 'none',
                      background: editorLangTab === 'en' ? '#0284c7' : isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9',
                      color: editorLangTab === 'en' ? '#ffffff' : isDark ? '#94a3b8' : '#64748b',
                    }}
                  >
                    English (EN)
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditorLangTab('rw')}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                      fontWeight: editorLangTab === 'rw' ? 700 : 500,
                      cursor: 'pointer',
                      border: 'none',
                      background: editorLangTab === 'rw' ? '#0284c7' : isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9',
                      color: editorLangTab === 'rw' ? '#ffffff' : isDark ? '#94a3b8' : '#64748b',
                    }}
                  >
                    Kinyarwanda (RW)
                  </button>
                </div>

                {editorLangTab === 'en' ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                        Badge (EN)
                      </label>
                      <input
                        type="text"
                        className="input"
                        value={formState.badge?.en || ''}
                        onChange={(e) => setFormState({ ...formState, badge: { ...formState.badge!, en: e.target.value } })}
                        placeholder="Statutory Decree"
                        style={{ width: '100%', fontSize: '0.82rem' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                        Title (EN) *
                      </label>
                      <input
                        type="text"
                        className="input"
                        value={formState.title?.en || ''}
                        onChange={(e) => setFormState({ ...formState, title: { ...formState.title!, en: e.target.value } })}
                        placeholder="Article title..."
                        style={{ width: '100%', fontSize: '0.82rem', fontWeight: 600 }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                        Summary (EN) *
                      </label>
                      <textarea
                        className="input"
                        rows={2}
                        value={formState.summary?.en || ''}
                        onChange={(e) => setFormState({ ...formState, summary: { ...formState.summary!, en: e.target.value } })}
                        placeholder="Short summary..."
                        style={{ width: '100%', fontSize: '0.82rem', resize: 'vertical' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                        Content (EN)
                      </label>
                      <textarea
                        className="input"
                        rows={6}
                        value={formState.content?.en || ''}
                        onChange={(e) => setFormState({ ...formState, content: { ...formState.content!, en: e.target.value } })}
                        placeholder="Full article content..."
                        style={{ width: '100%', fontSize: '0.82rem', resize: 'vertical' }}
                      />
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                        Ikirango (RW)
                      </label>
                      <input
                        type="text"
                        className="input"
                        value={formState.badge?.rw || ''}
                        onChange={(e) => setFormState({ ...formState, badge: { ...formState.badge!, rw: e.target.value } })}
                        placeholder="Iteka rya Perezida"
                        style={{ width: '100%', fontSize: '0.82rem' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                        Umutwe w'Inkuru (RW) *
                      </label>
                      <input
                        type="text"
                        className="input"
                        value={formState.title?.rw || ''}
                        onChange={(e) => setFormState({ ...formState, title: { ...formState.title!, rw: e.target.value } })}
                        placeholder="Umutwe w'inkuru..."
                        style={{ width: '100%', fontSize: '0.82rem', fontWeight: 600 }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                        Incamake (RW) *
                      </label>
                      <textarea
                        className="input"
                        rows={2}
                        value={formState.summary?.rw || ''}
                        onChange={(e) => setFormState({ ...formState, summary: { ...formState.summary!, rw: e.target.value } })}
                        placeholder="Incamake y'inkuru..."
                        style={{ width: '100%', fontSize: '0.82rem', resize: 'vertical' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                        Inyandiko Irambuye (RW)
                      </label>
                      <textarea
                        className="input"
                        rows={6}
                        value={formState.content?.rw || ''}
                        onChange={(e) => setFormState({ ...formState, content: { ...formState.content!, rw: e.target.value } })}
                        placeholder="Inyandiko yose..."
                        style={{ width: '100%', fontSize: '0.82rem', resize: 'vertical' }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '14px', borderTop: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setIsEditorOpen(false)}
                >
                  {isRw ? 'Reka' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ background: '#0284c7', borderColor: '#0284c7', minWidth: '110px' }}
                >
                  {isRw ? 'Bika' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── PREVIEW MODAL ── */}
      {previewArticle && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
          onClick={() => setPreviewArticle(null)}
        >
          <div
            className="glass-panel"
            style={{
              width: '100%',
              maxWidth: '740px',
              maxHeight: '90vh',
              overflowY: 'auto',
              borderRadius: '20px',
              background: isDark ? '#0f172a' : '#ffffff',
              border: isDark ? '1px solid rgba(255, 255, 255, 0.15)' : '1px solid #e2e8f0',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.5)',
              padding: '30px',
              position: 'relative',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewArticle(null)}
              style={{
                position: 'absolute',
                top: '18px',
                right: '18px',
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: isDark ? 'rgba(255, 255, 255, 0.08)' : '#f1f5f9',
                border: 'none',
                color: isDark ? '#ffffff' : '#0f172a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={16} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}>
              <span
                style={{
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  padding: '3px 10px',
                  borderRadius: '999px',
                  background: 'rgba(2, 132, 199, 0.12)',
                  color: '#0284c7',
                }}
              >
                {isRw ? previewArticle.badge.rw : previewArticle.badge.en}
              </span>
              <span style={{ fontSize: '0.78rem', color: isDark ? '#94a3b8' : '#64748b', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Calendar size={13} /> {previewArticle.date}
              </span>
            </div>

            <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a', lineHeight: 1.35, marginBottom: '12px' }}>
              {isRw ? previewArticle.title.rw : previewArticle.title.en}
            </h2>

            {previewArticle.author && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', color: isDark ? '#94a3b8' : '#64748b', marginBottom: '16px' }}>
                <User size={14} color="#0284c7" />
                <span>{previewArticle.author}</span>
              </div>
            )}

            {previewArticle.coverImageUrl && (
              <div style={{ borderRadius: '14px', overflow: 'hidden', marginBottom: '16px', maxHeight: '300px' }}>
                <img
                  src={previewArticle.coverImageUrl}
                  alt=""
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              </div>
            )}

            <div
              style={{
                fontSize: '0.96rem',
                fontWeight: 600,
                color: isDark ? '#e2e8f0' : '#0f172a',
                lineHeight: 1.6,
                marginBottom: '16px',
                padding: '12px 16px',
                borderRadius: '10px',
                background: isDark ? 'rgba(2, 132, 199, 0.08)' : '#f8fafc',
                borderLeft: '4px solid #0284c7',
              }}
            >
              {isRw ? previewArticle.summary.rw : previewArticle.summary.en}
            </div>

            <div
              style={{
                fontSize: '0.92rem',
                color: isDark ? '#cbd5e1' : '#334155',
                lineHeight: 1.7,
                whiteSpace: 'pre-line',
                marginBottom: '20px',
              }}
            >
              {(isRw ? previewArticle.content?.rw : previewArticle.content?.en) ||
                (isRw ? previewArticle.summary.rw : previewArticle.summary.en)}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  const target = previewArticle;
                  setPreviewArticle(null);
                  handleOpenEditModal(target);
                }}
              >
                {isRw ? 'Hindura' : 'Edit'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setPreviewArticle(null)}
              >
                {isRw ? 'Funga' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── DELETE CONFIRMATION MODAL ── */}
      {deleteConfirmId && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
          onClick={() => setDeleteConfirmId(null)}
        >
          <div
            className="glass-panel"
            style={{
              width: '100%',
              maxWidth: '400px',
              borderRadius: '18px',
              background: isDark ? '#0f172a' : '#ffffff',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              padding: '24px',
              textAlign: 'center',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <AlertCircle size={32} color="#ef4444" style={{ margin: '0 auto 12px auto' }} />
            <h4 style={{ margin: '0 0 8px 0', fontSize: '1.05rem', fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a' }}>
              {isRw ? 'Gusiba Inkuru?' : 'Delete Article?'}
            </h4>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginTop: '18px' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setDeleteConfirmId(null)}
              >
                {isRw ? 'Reka' : 'Cancel'}
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ background: '#ef4444', borderColor: '#ef4444' }}
                onClick={() => handleDeleteArticle(deleteConfirmId)}
              >
                {isRw ? 'Siba' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
      <LogoCropModal
        isOpen={isCropModalOpen}
        imageSrc={cropImageSrc}
        filename={cropFilename}
        title={isRw ? 'Kata Ifoto Ibanza (16:9)' : 'Crop Thumbnail (16:9)'}
        aspectRatio={16 / 9}
        isRw={isRw}
        onClose={() => {
          setIsCropModalOpen(false);
          setCropImageSrc(null);
        }}
        onCropComplete={handleThumbnailCropComplete}
      />
    </div>
  );
};
