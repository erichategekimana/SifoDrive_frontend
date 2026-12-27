import React, { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  Upload,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  FileText,
  Image as ImageIcon,
  Video,
} from 'lucide-react';
import {
  useAdminSettingsData,
  DEFAULT_PUBLIC_NEWSROOM,
  DEFAULT_NEWSROOM_ARTICLES,
  DEFAULT_NEWSROOM_CATEGORIES,
} from '../../../features/settings/hooks/useAdminSettingsData';
import type {
  NewsArticle,
  NewsArticleBlock,
  NewsArticleCategory,
  PublicNewsroomConfig,
} from '../../../features/settings/types';
import {
  validateAndConvertImage,
  uploadSchoolMedia,
} from '../../../features/settings/utils/schoolProgramMediaHelper';
import { persistPlatformConfigToLocal, savePlatformConfigSection } from '../../../utils/platformConfigStore';
import { useTranslation } from '../../../context/I18nContext';
import { useTheme } from '../../../context/ThemeContext';
import { useToast } from '../../../context/ToastContext';
import { useAuth } from '../../../context/AuthContext';
import { LogoCropModal } from '../../../features/settings/components/LogoCropModal';

const buildInitialBlocks = (article?: NewsArticle): NewsArticleBlock[] => {
  if (article?.blocks && article.blocks.length > 0) {
    return article.blocks;
  }
  const blocks: NewsArticleBlock[] = [];
  if (article?.media && article.media.length > 0) {
    article.media.forEach((m, idx) => {
      blocks.push({
        id: m.id || `block-media-${Date.now()}-${idx}`,
        type: m.type,
        url: m.url,
        caption: { en: m.caption || '', rw: m.caption || '' },
      });
    });
  }
  const enText = article?.content?.en || article?.summary?.en || '';
  const rwText = article?.content?.rw || article?.summary?.rw || '';
  blocks.push({
    id: `block-text-${Date.now()}`,
    type: 'text',
    content: { en: enText, rw: rwText },
  });
  return blocks;
};

export const AdminNewsroomEditorPage: React.FC = () => {
  const { articleId } = useParams<{ articleId?: string }>();
  const navigate = useNavigate();
  const { language } = useTranslation();
  const { theme } = useTheme();
  const { showToast } = useToast();
  const { user } = useAuth();
  const isDark = theme === 'dark';
  const isRw = language === 'rw';

  const {
    platformConfig,
    setPlatformConfig,
    handleUpdateNewsroom,
  } = useAdminSettingsData();

  const currentNewsroom: PublicNewsroomConfig = useMemo(() => {
    const incoming = platformConfig.publicNewsroom;
    return {
      ...DEFAULT_PUBLIC_NEWSROOM,
      ...(incoming || {}),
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

  const categories = currentNewsroom.categories || DEFAULT_NEWSROOM_CATEGORIES;
  const defaultCategoryId = categories[0]?.id || 'press_release';
  const articles = currentNewsroom.articles || [];
  const existingArticle = useMemo(
    () => (articleId ? articles.find((a) => a.id === articleId) : undefined),
    [articleId, articles]
  );

  const [editorLangTab, setEditorLangTab] = useState<'en' | 'rw'>('en');
  const [category, setCategory] = useState<string>(defaultCategoryId);
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [author, setAuthor] = useState<string>(user?.fullName || 'Training Administration');
  const [isPublished, setIsPublished] = useState<boolean>(true);
  const [isFeatured, setIsFeatured] = useState<boolean>(false);
  const [coverImageUrl, setCoverImageUrl] = useState<string>('');
  const [title, setTitle] = useState<{ en: string; rw: string }>({ en: '', rw: '' });
  const [summary, setSummary] = useState<{ en: string; rw: string }>({ en: '', rw: '' });
  const [blocks, setBlocks] = useState<NewsArticleBlock[]>(() => buildInitialBlocks());

  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [isCropModalOpen, setIsCropModalOpen] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [cropFilename, setCropFilename] = useState<string>('');
  const [uploadingBlockId, setUploadingBlockId] = useState<string | null>(null);

  useEffect(() => {
    if (existingArticle) {
      setCategory(existingArticle.category || defaultCategoryId);
      setDate(existingArticle.date || new Date().toISOString().split('T')[0]);
      setAuthor(existingArticle.author || user?.fullName || 'Training Administration');
      setIsPublished(existingArticle.isPublished !== false);
      setIsFeatured(!!existingArticle.isFeatured);
      setCoverImageUrl(existingArticle.coverImageUrl || '');
      setTitle({ en: existingArticle.title?.en || '', rw: existingArticle.title?.rw || '' });
      setSummary({ en: existingArticle.summary?.en || '', rw: existingArticle.summary?.rw || '' });
      setBlocks(buildInitialBlocks(existingArticle));
    }
  }, [existingArticle, defaultCategoryId, user?.fullName]);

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
      setCoverImageUrl(uploadedUrl);
      showToast(isRw ? 'Ifoto yashyizweho' : 'Thumbnail cropped and uploaded', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to upload cropped thumbnail', 'error');
    } finally {
      setIsUploadingCover(false);
      setCropImageSrc(null);
    }
  };

  const addTextBlock = () => {
    setBlocks((prev) => [
      ...prev,
      { id: `block-text-${Date.now()}`, type: 'text', content: { en: '', rw: '' } },
    ]);
  };

  const addMediaBlock = (type: 'image' | 'video', url = '') => {
    setBlocks((prev) => [
      ...prev,
      { id: `block-${type}-${Date.now()}`, type, url, caption: { en: '', rw: '' } },
    ]);
  };

  const handleUploadBlockImage = async (blockId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBlockId(blockId);
    try {
      const processed = await validateAndConvertImage(file, 1600, 0.85);
      const uploadedUrl = await uploadSchoolMedia(processed.filename, processed.dataUrl);
      setBlocks((prev) =>
        prev.map((b) => (b.id === blockId && b.type !== 'text' ? { ...b, url: uploadedUrl } : b))
      );
      showToast(isRw ? 'Ifoto yongeweho' : 'Image uploaded', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to upload image', 'error');
    } finally {
      setUploadingBlockId(null);
      if (e.target) e.target.value = '';
    }
  };

  const moveBlock = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= blocks.length) return;
    setBlocks((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const removeBlock = (blockId: string) => {
    setBlocks((prev) => prev.filter((b) => b.id !== blockId));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.en.trim() && !title.rw.trim()) {
      showToast(isRw ? 'Shyiramo umutwe w\'inkuru' : 'Please enter an article title', 'error');
      return;
    }

    const titleEn = title.en.trim() || title.rw.trim();
    const titleRw = title.rw.trim() || title.en.trim();
    const summaryEn = summary.en.trim() || summary.rw.trim();
    const summaryRw = summary.rw.trim() || summary.en.trim();

    const joinedEn = blocks
      .filter((b): b is Extract<NewsArticleBlock, { type: 'text' }> => b.type === 'text')
      .map((b) => b.content.en.trim())
      .filter(Boolean)
      .join('\n\n') || summaryEn;

    const joinedRw = blocks
      .filter((b): b is Extract<NewsArticleBlock, { type: 'text' }> => b.type === 'text')
      .map((b) => b.content.rw.trim())
      .filter(Boolean)
      .join('\n\n') || summaryRw;

    const cleanBlocks = blocks.filter((b) =>
      b.type === 'text' ? b.content.en.trim() || b.content.rw.trim() : b.url.trim()
    );

    const articleData: NewsArticle = {
      id: existingArticle?.id || `news-${Date.now()}`,
      category: (category as NewsArticleCategory) || defaultCategoryId,
      badge: existingArticle?.badge || { en: 'Official Bulletin', rw: "Itangazo ry'Ubutegetsi" },
      title: { en: titleEn, rw: titleRw },
      summary: { en: summaryEn, rw: summaryRw },
      content: { en: joinedEn, rw: joinedRw },
      date: date || new Date().toISOString().split('T')[0],
      readTime: existingArticle?.readTime || '4 min read',
      isFeatured: isPublished && isFeatured,
      isPublished,
      author: author.trim() || 'Training Administration',
      coverImageUrl: coverImageUrl.trim(),
      blocks: cleanBlocks,
    };

    let updatedArticles = existingArticle
      ? articles.map((a) => (a.id === existingArticle.id ? articleData : a))
      : [articleData, ...articles];

    if (isFeatured) {
      updatedArticles = updatedArticles.map((a) => ({
        ...a,
        isFeatured: a.id === articleData.id,
      }));
    }

    const nextNewsroom: PublicNewsroomConfig = {
      ...currentNewsroom,
      articles: updatedArticles,
    };
    const nextConfig = {
      ...platformConfig,
      publicNewsroom: nextNewsroom,
    };

    setPlatformConfig(nextConfig);
    handleUpdateNewsroom(nextNewsroom);
    try {
      persistPlatformConfigToLocal(nextConfig);
      window.dispatchEvent(new CustomEvent('sifo_platform_config_updated', { detail: nextConfig }));
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const ch = new BroadcastChannel('sifo_platform_sync');
        ch.postMessage({ publicNewsroom: nextNewsroom });
        ch.close();
      }
      savePlatformConfigSection('publicNewsroom', nextNewsroom).catch(() => {});
      if (import.meta.env.DEV) {
        fetch('/platform-settings-sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(nextConfig),
        }).catch(() => {});
      }
    } catch (err) {
      console.warn('Failed to persist newsroom article', err);
    }

    showToast(
      existingArticle
        ? isRw ? 'Inkuru yavuguruwe' : 'Article updated'
        : isRw ? 'Inkuru yashyizweho' : 'Article created',
      'success'
    );
    navigate('/admin/newsroom');
  };

  const cardStyle: React.CSSProperties = {
    borderRadius: '18px',
    padding: '22px',
    background: isDark ? 'rgba(30, 41, 59, 0.72)' : '#ffffff',
    border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0',
    boxShadow: isDark ? '0 10px 25px rgba(0, 0, 0, 0.3)' : '0 4px 16px rgba(15, 23, 42, 0.04)',
  };

  return (
    <div style={{ padding: '24px 32px', maxWidth: '1360px', margin: '0 auto' }}>
      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
        {/* Header Bar */}
        <div
          style={{
            ...cardStyle,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => navigate('/admin/newsroom')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <ArrowLeft size={15} />
              <span>{isRw ? 'Subira Inyuma' : 'Back to Newsroom'}</span>
            </button>
            <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a' }}>
              {existingArticle
                ? isRw ? 'Hindura Inkuru' : 'Edit Article'
                : isRw ? 'Andika Inkuru Nshya' : 'New Article'}
            </h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: '4px', padding: '3px', borderRadius: '10px', background: isDark ? 'rgba(15,23,42,0.7)' : '#f1f5f9' }}>
              {(['en', 'rw'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setEditorLangTab(lang)}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '8px',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    background: editorLangTab === lang ? '#0284c7' : 'transparent',
                    color: editorLangTab === lang ? '#ffffff' : isDark ? '#94a3b8' : '#475569',
                  }}
                >
                  {lang === 'en' ? 'English (EN)' : 'Kinyarwanda (RW)'}
                </button>
              ))}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-sm"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: '#0284c7',
                borderColor: '#0284c7',
                padding: '8px 18px',
              }}
            >
              <Save size={15} />
              <span>{isRw ? 'Bika Inkuru' : 'Save Article'}</span>
            </button>
          </div>
        </div>

        {/* Main 2-Column Workspace */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '22px', alignItems: 'flex-start' }}>
          {/* Left: Title, Summary & Flexible Content Blocks */}
          <div style={{ flex: '1 1 680px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '6px', color: isDark ? '#94a3b8' : '#64748b' }}>
                  {editorLangTab === 'en' ? 'Article Title (EN)' : 'Umutwe w\'Inkuru (RW)'} *
                </label>
                <input
                  type="text"
                  className="input"
                  value={title[editorLangTab]}
                  onChange={(e) => setTitle({ ...title, [editorLangTab]: e.target.value })}
                  placeholder={editorLangTab === 'en' ? 'Enter headline...' : 'Andika umutwe w\'inkuru...'}
                  style={{ width: '100%', fontSize: '1rem', fontWeight: 700 }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '6px', color: isDark ? '#94a3b8' : '#64748b' }}>
                  {editorLangTab === 'en' ? 'Summary / Lead (EN)' : 'Incamake (RW)'}
                </label>
                <textarea
                  className="input"
                  rows={2}
                  value={summary[editorLangTab]}
                  onChange={(e) => setSummary({ ...summary, [editorLangTab]: e.target.value })}
                  placeholder={editorLangTab === 'en' ? 'Short summary shown on cards...' : 'Incamake igaragara ku ikarita...'}
                  style={{ width: '100%', fontSize: '0.88rem', resize: 'vertical' }}
                />
              </div>
            </div>

            {/* Flexible Content Blocks */}
            <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <span style={{ fontSize: '0.9rem', fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a' }}>
                  {isRw ? 'Ibikubiye mu Nkuru (Inyandiko, Amafoto na Video)' : 'Article Body (Text, Images & Videos)'}
                </span>
                <span style={{ fontSize: '0.75rem', color: isDark ? '#94a3b8' : '#64748b' }}>
                  {blocks.length} {isRw ? 'ibice' : 'blocks'}
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {blocks.map((block, index) => (
                  <div
                    key={block.id}
                    style={{
                      padding: '14px',
                      borderRadius: '14px',
                      background: isDark ? 'rgba(15, 23, 42, 0.55)' : '#f8fafc',
                      border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.76rem', fontWeight: 700, color: '#0284c7' }}>
                        {block.type === 'text' ? <FileText size={14} /> : block.type === 'image' ? <ImageIcon size={14} /> : <Video size={14} />}
                        <span>
                          {block.type === 'text'
                            ? isRw ? 'Inyandiko' : 'Text Block'
                            : block.type === 'image'
                            ? isRw ? 'Ifoto' : 'Image Block'
                            : 'Video Block'}
                        </span>
                      </div>

                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={index === 0}
                          onClick={() => moveBlock(index, -1)}
                          title="Move up"
                          style={{ padding: '4px 7px' }}
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={index === blocks.length - 1}
                          onClick={() => moveBlock(index, 1)}
                          title="Move down"
                          style={{ padding: '4px 7px' }}
                        >
                          <ArrowDown size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => removeBlock(block.id)}
                          title="Remove block"
                          style={{ padding: '4px 7px', color: '#ef4444' }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    {block.type === 'text' ? (
                      <textarea
                        className="input"
                        rows={5}
                        value={block.content[editorLangTab]}
                        onChange={(e) =>
                          setBlocks((prev) =>
                            prev.map((b) =>
                              b.id === block.id && b.type === 'text'
                                ? { ...b, content: { ...b.content, [editorLangTab]: e.target.value } }
                                : b
                            )
                          )
                        }
                        placeholder={editorLangTab === 'en' ? 'Write paragraph text...' : 'Andika igika...'}
                        style={{ width: '100%', fontSize: '0.88rem', resize: 'vertical' }}
                      />
                    ) : (
                      <>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                          {block.type === 'image' && (
                            <label
                              className="btn btn-secondary btn-sm"
                              style={{ cursor: uploadingBlockId === block.id ? 'wait' : 'pointer', margin: 0, display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                            >
                              <Upload size={13} />
                              <span>{uploadingBlockId === block.id ? '...' : isRw ? 'Shyiraho Ifoto' : 'Upload Image'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleUploadBlockImage(block.id, e)}
                                style={{ display: 'none' }}
                              />
                            </label>
                          )}
                          <input
                            type="text"
                            className="input"
                            value={block.url}
                            onChange={(e) =>
                              setBlocks((prev) =>
                                prev.map((b) =>
                                  b.id === block.id && b.type !== 'text' ? { ...b, url: e.target.value } : b
                                )
                              )
                            }
                            placeholder={block.type === 'video' ? 'https://youtube.com/... or .mp4' : 'https://...'}
                            style={{ flex: 1, minWidth: '200px', fontSize: '0.82rem' }}
                          />
                        </div>

                        {block.url && block.type === 'image' && (
                          <img
                            src={block.url}
                            alt="Block preview"
                            style={{ width: '100%', maxHeight: '240px', objectFit: 'cover', borderRadius: '10px', display: 'block' }}
                          />
                        )}

                        <input
                          type="text"
                          className="input"
                          value={block.caption?.[editorLangTab] || ''}
                          onChange={(e) =>
                            setBlocks((prev) =>
                              prev.map((b) =>
                                b.id === block.id && b.type !== 'text'
                                  ? { ...b, caption: { en: b.caption?.en || '', rw: b.caption?.rw || '', [editorLangTab]: e.target.value } }
                                  : b
                              )
                            )
                          }
                          placeholder={editorLangTab === 'en' ? 'Caption under media (optional)...' : 'Ibisobanuro munsi ya media...'}
                          style={{ width: '100%', fontSize: '0.8rem' }}
                        />
                      </>
                    )}
                  </div>
                ))}
              </div>

              {/* Add Block Toolbar */}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', paddingTop: '6px' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={addTextBlock}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <Plus size={14} />
                  <span>{isRw ? 'Ongeraho Inyandiko' : 'Add Text'}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => addMediaBlock('image')}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <ImageIcon size={14} />
                  <span>{isRw ? 'Ongeraho Ifoto' : 'Add Image'}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => addMediaBlock('video')}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <Video size={14} />
                  <span>{isRw ? 'Ongeraho Video' : 'Add Video'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right: Metadata & Thumbnail */}
          <div style={{ flex: '0 1 340px', minWidth: '280px', width: '100%', display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ fontSize: '0.9rem', fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a' }}>
                {isRw ? 'Ibiranga Inkuru' : 'Publishing'}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                  {isRw ? 'Icyiciro' : 'Category'}
                </label>
                <select
                  className="input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  style={{ width: '100%', fontSize: '0.84rem' }}
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {isRw ? cat.label.rw || cat.label.en : cat.label.en || cat.label.rw}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                  {isRw ? 'Itariki' : 'Date'}
                </label>
                <input
                  type="date"
                  className="input"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  style={{ width: '100%', fontSize: '0.84rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                  {isRw ? 'Umwanditsi' : 'Author'}
                </label>
                <input
                  type="text"
                  className="input"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  style={{ width: '100%', fontSize: '0.84rem' }}
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.84rem', fontWeight: 600, color: isDark ? '#ffffff' : '#0f172a' }}>
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setIsPublished(checked);
                    if (!checked) setIsFeatured(false);
                  }}
                  style={{ accentColor: '#0284c7' }}
                />
                <span>{isRw ? 'Shyira Ahabona' : 'Published'}</span>
              </label>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: isPublished ? 'pointer' : 'not-allowed',
                  opacity: isPublished ? 1 : 0.5,
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  color: isDark ? '#ffffff' : '#0f172a',
                }}
              >
                <input
                  type="checkbox"
                  disabled={!isPublished}
                  checked={isPublished && isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  style={{ accentColor: '#059669' }}
                />
                <span>{isRw ? 'Gira Inkuru Nyamukuru' : 'Pin as Top Headline'}</span>
              </label>
            </div>

            <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ fontSize: '0.9rem', fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a' }}>
                {isRw ? 'Ifoto Ibanza (Thumbnail)' : 'Thumbnail / Cover Image'}
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <label
                  className="btn btn-secondary btn-sm"
                  style={{ cursor: isUploadingCover ? 'wait' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px', margin: 0 }}
                >
                  <Upload size={14} />
                  <span>
                    {isUploadingCover
                      ? '...'
                      : coverImageUrl
                      ? isRw ? 'Hindura Ifoto' : 'Change & Crop'
                      : isRw ? 'Shyiraho Ifoto' : 'Upload & Crop'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCoverImageUpload}
                    style={{ display: 'none' }}
                  />
                </label>

                {coverImageUrl && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setCoverImageUrl('')}
                    style={{ color: '#ef4444' }}
                  >
                    {isRw ? 'Siba' : 'Remove'}
                  </button>
                )}
              </div>

              {coverImageUrl && (
                <div
                  style={{
                    width: '100%',
                    aspectRatio: '16 / 9',
                    borderRadius: '10px',
                    overflow: 'hidden',
                    border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid #cbd5e1',
                    background: isDark ? '#0f172a' : '#f1f5f9',
                  }}
                >
                  <img
                    src={coverImageUrl}
                    alt="Thumbnail preview"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </form>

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

export default AdminNewsroomEditorPage;

