import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  ArrowRight,
  Megaphone,
  Mail,
  CheckCircle2,
  X,
  User,
  Search,
  Pin,
  Pencil,
  Save,
} from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { PublicPageBackground } from '../../components/layout/PublicPageBackground';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { usePublicNewsroom } from '../../hooks/usePublicNewsroom';
import type { NewsArticle } from '../../features/settings/types';
import {
  getPlatformConfigSnapshot,
  persistPlatformConfigToLocal,
} from '../../utils/platformConfigStore';

export const NewsroomPage: React.FC = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const { user } = useAuth();
  const isAdmin =
    user?.role === 'TRAINING_ADMIN' ||
    user?.role === 'SYSTEM_ADMIN' ||
    Boolean(user?.isSystemAdmin?.()) ||
    Boolean(user?.isTrainingAdmin?.());
  const { newsroomConfig, categories: configCategories, articles, isRw } = usePublicNewsroom();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [selectedCategory, setSelectedCategory] = useState<string>(
    () => configCategories[0]?.id || 'press_release'
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [isEditingAlerts, setIsEditingAlerts] = useState(false);
  const [alertsDraft, setAlertsDraft] = useState({
    newsletterEnabled: true,
    titleEn: '',
    titleRw: '',
    subtitleEn: '',
    subtitleRw: '',
    placeholderEn: '',
    placeholderRw: '',
    buttonEn: '',
    buttonRw: '',
    successEn: '',
    successRw: '',
  });

  const legacyArticleId = searchParams.get('article');
  useEffect(() => {
    if (legacyArticleId) {
      navigate(`/newsroom/${encodeURIComponent(legacyArticleId)}`, { replace: true });
    }
  }, [legacyArticleId, navigate]);

  const openArticle = (art: NewsArticle) => {
    navigate(`/newsroom/${encodeURIComponent(art.id)}`);
  };

  // The single Pinned Headline article chosen by Admin (falls back to first published article)
  const headlineArticle: NewsArticle | null = useMemo(() => {
    if (articles.length === 0) return null;
    return articles.find((a) => a.isFeatured) || articles[0];
  }, [articles]);

  const categories = useMemo(() => {
    return configCategories.map((cat) => ({
      id: cat.id,
      label: isRw ? cat.label.rw || cat.label.en : cat.label.en || cat.label.rw,
    }));
  }, [isRw, configCategories]);

  useEffect(() => {
    if (categories.length > 0 && !categories.some((c) => c.id === selectedCategory)) {
      setSelectedCategory(categories[0].id);
    }
  }, [categories, selectedCategory]);

  const filteredArticles = useMemo(() => {
    return articles.filter((art) => {
      if (selectedCategory && art.category !== selectedCategory) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const title = (isRw ? art.title.rw : art.title.en)?.toLowerCase() || '';
        const summary = (isRw ? art.summary.rw : art.summary.en)?.toLowerCase() || '';
        const badge = (isRw ? art.badge.rw : art.badge.en)?.toLowerCase() || '';
        const author = (art.author || '').toLowerCase();
        return title.includes(q) || summary.includes(q) || badge.includes(q) || author.includes(q);
      }
      return true;
    });
  }, [articles, selectedCategory, searchQuery, isRw]);

  const gridArticles = filteredArticles;

  const newsletterTitleText = isRw
    ? newsroomConfig.newsletterTitle?.rw || 'Akira Amatangazo ku Imeri Yawe'
    : newsroomConfig.newsletterTitle?.en || 'Get Exam & Traffic Law Alerts';

  const newsletterSubtitleText = isRw
    ? newsroomConfig.newsletterSubtitle?.rw || "Menya ako kanya igihe hatangajwe amatariki mashya y'ibizamini cyangwa amategeko."
    : newsroomConfig.newsletterSubtitle?.en || 'Instant email updates when new exam dates or regulations are published.';

  const newsletterPlaceholderText = isRw
    ? newsroomConfig.newsletterPlaceholder?.rw || 'Injiza imeri yawe...'
    : newsroomConfig.newsletterPlaceholder?.en || 'Enter your email...';

  const newsletterButtonLabel = isRw
    ? newsroomConfig.newsletterButtonText?.rw || 'Iyandikishe'
    : newsroomConfig.newsletterButtonText?.en || 'Subscribe';

  const newsletterSuccessLabel = isRw
    ? newsroomConfig.newsletterSuccessText?.rw || 'Imeri yawe yanditswe neza.'
    : newsroomConfig.newsletterSuccessText?.en || 'Subscribed successfully.';

  const openAlertsEditor = () => {
    setAlertsDraft({
      newsletterEnabled: newsroomConfig.newsletterEnabled !== false,
      titleEn: newsroomConfig.newsletterTitle?.en || 'Get Exam & Traffic Law Alerts',
      titleRw: newsroomConfig.newsletterTitle?.rw || 'Akira Amatangazo ku Imeri Yawe',
      subtitleEn:
        newsroomConfig.newsletterSubtitle?.en ||
        'Instant email updates when new exam dates or regulations are published.',
      subtitleRw:
        newsroomConfig.newsletterSubtitle?.rw ||
        "Menya ako kanya igihe hatangajwe amatariki mashya y'ibizamini cyangwa amategeko.",
      placeholderEn: newsroomConfig.newsletterPlaceholder?.en || 'Enter your email...',
      placeholderRw: newsroomConfig.newsletterPlaceholder?.rw || 'Injiza imeri yawe...',
      buttonEn: newsroomConfig.newsletterButtonText?.en || 'Subscribe',
      buttonRw: newsroomConfig.newsletterButtonText?.rw || 'Iyandikishe',
      successEn: newsroomConfig.newsletterSuccessText?.en || 'Subscribed successfully.',
      successRw: newsroomConfig.newsletterSuccessText?.rw || 'Imeri yawe yanditswe neza.',
    });
    setIsEditingAlerts(true);
  };

  const handleSaveAlerts = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const snapshot = getPlatformConfigSnapshot();
      const existingNewsroom = snapshot.publicNewsroom || { ...newsroomConfig, articles };
      const nextNewsroom = {
        ...existingNewsroom,
        newsletterEnabled: alertsDraft.newsletterEnabled,
        newsletterTitle: { en: alertsDraft.titleEn, rw: alertsDraft.titleRw },
        newsletterSubtitle: { en: alertsDraft.subtitleEn, rw: alertsDraft.subtitleRw },
        newsletterPlaceholder: { en: alertsDraft.placeholderEn, rw: alertsDraft.placeholderRw },
        newsletterButtonText: { en: alertsDraft.buttonEn, rw: alertsDraft.buttonRw },
        newsletterSuccessText: { en: alertsDraft.successEn, rw: alertsDraft.successRw },
      };
      const nextConfig = {
        ...snapshot,
        publicNewsroom: nextNewsroom,
      };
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
      console.warn('Failed to save newsroom alerts section', err);
    }
    setIsEditingAlerts(false);
  };

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newsletterEmail.trim()) {
      setSubscribed(true);
    }
  };

  return (
    <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <PublicPageBackground />
      <Navbar />

      <main
        style={{
          position: 'relative',
          zIndex: 1,
          maxWidth: '1240px',
          width: '100%',
          margin: '0 auto',
          padding: 'clamp(24px, 5vw, 40px) clamp(14px, 4vw, 24px) clamp(48px, 7vw, 72px) clamp(14px, 4vw, 24px)',
          flex: 1,
        }}
      >
        {/* ── TOP PINNED HEADLINE ARTICLE ── */}
        {headlineArticle && (
          <article
            onClick={() => openArticle(headlineArticle)}
            style={{
              borderRadius: 'clamp(20px, 4vw, 28px)',
              overflow: 'hidden',
              marginBottom: '28px',
              background: isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(255, 255, 255, 0.96)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              border: isDark ? '1px solid rgba(56, 189, 248, 0.25)' : '1px solid rgba(2, 132, 199, 0.25)',
              boxShadow: isDark
                ? '0 25px 50px -12px rgba(0, 0, 0, 0.6)'
                : '0 20px 40px -10px rgba(15, 23, 42, 0.08)',
              display: 'grid',
              gridTemplateColumns: headlineArticle.coverImageUrl
                ? 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))'
                : '1fr',
              cursor: 'pointer',
              transition: 'transform 0.2s ease, box-shadow 0.2s ease',
            }}
          >
            {headlineArticle.coverImageUrl && (
              <div style={{ width: '100%', height: '100%', minHeight: 'clamp(200px, 35vw, 320px)', overflow: 'hidden', background: isDark ? '#0f172a' : '#f1f5f9' }}>
                <img
                  src={headlineArticle.coverImageUrl}
                  alt={isRw ? headlineArticle.title.rw : headlineArticle.title.en}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              </div>
            )}

                        <div
              style={{
                padding: 'clamp(28px, 4vw, 44px)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
                          <div>
                            <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    flexWrap: 'wrap',
                    marginBottom: '18px',
                  }}
                >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        fontSize: '0.74rem',
                        fontWeight: 800,
                        padding: '5px 12px',
                        borderRadius: '999px',
                        background: 'rgba(5, 150, 105, 0.12)',
                        color: isDark ? '#34d399' : '#059669',
                        border: '1px solid rgba(5, 150, 105, 0.3)',
                        letterSpacing: '0.03em',
                      }}
                    >
                      <Pin size={12} />
                      <span>{isRw ? 'INKURU NYAMUKURU' : 'HEADLINE'}</span>
                    </span>
                  </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', fontSize: '0.82rem', color: isDark ? '#94a3b8' : '#64748b' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <Calendar size={14} />
                      {headlineArticle.date}
                    </span>
                  </div>
                </div>

                <h1
                  style={{
                    fontSize: 'clamp(1.55rem, 3vw, 2.3rem)',
                    fontWeight: 800,
                    color: isDark ? '#ffffff' : '#0f172a',
                    letterSpacing: '-0.02em',
                    lineHeight: 1.28,
                    marginBottom: '14px',
                  }}
                >
                  {isRw ? headlineArticle.title.rw : headlineArticle.title.en}
                </h1>

                <p
                  style={{
                    fontSize: '1.02rem',
                    color: isDark ? '#cbd5e1' : '#334155',
                    lineHeight: 1.65,
                    marginBottom: '24px',
                    maxWidth: '880px',
                  }}
                >
                  {isRw ? headlineArticle.summary.rw : headlineArticle.summary.en}
                </p>
              </div>

                          <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px',
                  paddingTop: '18px',
                  borderTop: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem', fontWeight: 600, color: isDark ? '#94a3b8' : '#64748b' }}>
                  <User size={14} color={isDark ? '#38bdf8' : '#0284c7'} />
                  {headlineArticle.author || 'Sifo Drive'}
                </span>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openArticle(headlineArticle);
                  }}
                  className="btn btn-primary btn-sm"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '10px 20px',
                    borderRadius: '999px',
                    fontWeight: 700,
                    background: '#0284c7',
                    borderColor: '#0284c7',
                  }}
                >
                  <span>{isRw ? 'Soma Inkuru' : 'Read Full Story'}</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          </article>
        )}

        {/* ── FILTER PILLS & SEARCH BAR ── */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap',
            marginBottom: '24px',
            padding: '14px 20px',
            borderRadius: '20px',
            background: isDark ? 'rgba(15, 23, 42, 0.75)' : 'rgba(255, 255, 255, 0.92)',
            border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(226, 232, 240, 0.9)',
          }}
        >
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {categories.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  style={{
                    padding: '6px 10px',
                    borderRadius: '8px',
                    fontSize: '0.88rem',
                    fontWeight: active ? 700 : 600,
                    cursor: 'pointer',
                    border: 'none',
                    background: 'transparent',
                    color: active
                      ? isDark
                        ? '#38bdf8'
                        : '#0284c7'
                      : isDark
                      ? '#94a3b8'
                      : '#475569',
                    transition: 'color 0.15s ease',
                  }}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div style={{ position: 'relative', minWidth: 'min(100%, 220px)', flex: '1 1 240px' }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: isDark ? '#94a3b8' : '#64748b',
                pointerEvents: 'none',
              }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isRw ? 'Shakisha...' : 'Search...'}
              className="input"
              style={{
                width: '100%',
                padding: '7px 30px 7px 34px',
                fontSize: '0.84rem',
                borderRadius: '999px',
                background: isDark ? 'rgba(30, 41, 59, 0.65)' : '#f8fafc',
                border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #cbd5e1',
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                  color: isDark ? '#94a3b8' : '#64748b',
                  display: 'flex',
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* ── ARTICLES GRID ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: '24px' }}>
          {gridArticles.map((art) => (
            <article
              key={art.id}
              onClick={() => openArticle(art)}
              style={{
                borderRadius: '24px',
                overflow: 'hidden',
                background: isDark ? 'rgba(30, 41, 59, 0.72)' : 'rgba(255, 255, 255, 0.96)',
                border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(226, 232, 240, 0.95)',
                boxShadow: isDark ? '0 10px 25px -5px rgba(0, 0, 0, 0.4)' : '0 10px 25px -5px rgba(0, 0, 0, 0.05)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                cursor: 'pointer',
                transition: 'transform 0.15s ease',
              }}
            >
                          <div>
                {art.coverImageUrl && (
                  <div style={{ width: '100%', aspectRatio: '16 / 9', overflow: 'hidden', borderBottom: isDark ? '1px solid rgba(255,255,255,0.06)' : '1px solid #f1f5f9', background: isDark ? '#0f172a' : '#f1f5f9' }}>
                    <img
                      src={art.coverImageUrl}
                      alt={isRw ? art.title.rw : art.title.en}
                      loading="lazy"
                      decoding="async"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  </div>
                )}

                <div style={{ padding: 'clamp(18px, 4vw, 26px) clamp(18px, 4vw, 26px) 0 clamp(18px, 4vw, 26px)' }}>
                  <h3 style={{ fontSize: '1.18rem', fontWeight: 800, marginBottom: '10px', color: isDark ? '#ffffff' : '#0f172a', lineHeight: 1.4 }}>
                    {isRw ? art.title.rw : art.title.en}
                  </h3>

                  <p style={{ fontSize: '0.9rem', color: isDark ? '#94a3b8' : '#475569', lineHeight: 1.6, marginBottom: '20px' }}>
                    {isRw ? art.summary.rw : art.summary.en}
                  </p>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '8px',
                  borderTop: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(226, 232, 240, 0.8)',
                  padding: '14px clamp(18px, 4vw, 26px) 22px clamp(18px, 4vw, 26px)',
                }}
              >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: isDark ? '#94a3b8' : '#64748b' }}>
                  <Calendar size={13} />
                  <span>{art.date}</span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openArticle(art);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '0.86rem',
                    fontWeight: 700,
                    color: isDark ? '#38bdf8' : '#0284c7',
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                  }}
                >
                  <span>{isRw ? 'Soma' : 'Read'}</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </article>
          ))}
        </div>

        {filteredArticles.length === 0 && (
          <div
            style={{
              textAlign: 'center',
              padding: '56px 24px',
              borderRadius: '20px',
              background: isDark ? 'rgba(15, 23, 42, 0.6)' : '#ffffff',
              border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0',
            }}
          >
            <Megaphone size={36} color={isDark ? '#94a3b8' : '#64748b'} style={{ margin: '0 auto 10px auto' }} />
            <h4 style={{ margin: '0 0 6px 0', fontSize: '1.05rem', fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a' }}>
              {isRw ? 'Nta makuru yabonetse' : 'No updates found'}
            </h4>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn btn-secondary btn-sm"
              style={{ marginTop: '10px' }}
            >
              {isRw ? 'Ongera Ufungure' : 'Refresh'}
            </button>
          </div>
        )}
      </main>

      {/* Optional Newsletter Section */}
      {(newsroomConfig.newsletterEnabled !== false || isAdmin) && (
        <section style={{ position: 'relative', zIndex: 1, padding: '0 clamp(14px, 4vw, 24px) clamp(48px, 7vw, 72px) clamp(14px, 4vw, 24px)', maxWidth: '840px', margin: '0 auto', width: '100%' }}>
          <div
            style={{
              position: 'relative',
              borderRadius: '24px',
              padding: 'clamp(20px, 4vw, 32px)',
              background: isDark ? 'rgba(15, 23, 42, 0.82)' : '#ffffff',
              border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(226, 232, 240, 0.9)',
              boxShadow: isDark ? '0 15px 35px rgba(0, 0, 0, 0.45)' : '0 10px 25px rgba(15, 23, 42, 0.05)',
              textAlign: isEditingAlerts ? 'left' : 'center',
            }}
          >
            {isAdmin && !isEditingAlerts && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '10px' }}>
                <button
                  type="button"
                  onClick={openAlertsEditor}
                  className="btn btn-secondary btn-sm"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '0.78rem',
                  }}
                >
                  <Pencil size={13} />
                  <span>{isRw ? 'Hindura' : 'Edit'}</span>
                </button>
              </div>
            )}

            {isEditingAlerts ? (
              <form onSubmit={handleSaveAlerts} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a', margin: 0 }}>
                    {isRw ? 'Hindura Igice cyo Kwakira Amatangazo' : 'Edit Alerts Section'}
                  </h3>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600, color: isDark ? '#e2e8f0' : '#334155' }}>
                    <input
                      type="checkbox"
                      checked={alertsDraft.newsletterEnabled}
                      onChange={(e) => setAlertsDraft((prev) => ({ ...prev, newsletterEnabled: e.target.checked }))}
                      style={{ accentColor: '#0284c7' }}
                    />
                    <span>{isRw ? 'Erekana ku rubuga' : 'Show on public page'}</span>
                  </label>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                      Title (English)
                    </label>
                    <input
                      type="text"
                      className="input"
                      value={alertsDraft.titleEn}
                      onChange={(e) => setAlertsDraft((prev) => ({ ...prev, titleEn: e.target.value }))}
                      style={{ width: '100%', fontSize: '0.86rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                      Title (Kinyarwanda)
                    </label>
                    <input
                      type="text"
                      className="input"
                      value={alertsDraft.titleRw}
                      onChange={(e) => setAlertsDraft((prev) => ({ ...prev, titleRw: e.target.value }))}
                      style={{ width: '100%', fontSize: '0.86rem' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                      Subtitle (English)
                    </label>
                    <input
                      type="text"
                      className="input"
                      value={alertsDraft.subtitleEn}
                      onChange={(e) => setAlertsDraft((prev) => ({ ...prev, subtitleEn: e.target.value }))}
                      style={{ width: '100%', fontSize: '0.86rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                      Subtitle (Kinyarwanda)
                    </label>
                    <input
                      type="text"
                      className="input"
                      value={alertsDraft.subtitleRw}
                      onChange={(e) => setAlertsDraft((prev) => ({ ...prev, subtitleRw: e.target.value }))}
                      style={{ width: '100%', fontSize: '0.86rem' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                      Email Placeholder (English)
                    </label>
                    <input
                      type="text"
                      className="input"
                      value={alertsDraft.placeholderEn}
                      onChange={(e) => setAlertsDraft((prev) => ({ ...prev, placeholderEn: e.target.value }))}
                      style={{ width: '100%', fontSize: '0.86rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                      Email Placeholder (Kinyarwanda)
                    </label>
                    <input
                      type="text"
                      className="input"
                      value={alertsDraft.placeholderRw}
                      onChange={(e) => setAlertsDraft((prev) => ({ ...prev, placeholderRw: e.target.value }))}
                      style={{ width: '100%', fontSize: '0.86rem' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                      Button Text (English)
                    </label>
                    <input
                      type="text"
                      className="input"
                      value={alertsDraft.buttonEn}
                      onChange={(e) => setAlertsDraft((prev) => ({ ...prev, buttonEn: e.target.value }))}
                      style={{ width: '100%', fontSize: '0.86rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                      Button Text (Kinyarwanda)
                    </label>
                    <input
                      type="text"
                      className="input"
                      value={alertsDraft.buttonRw}
                      onChange={(e) => setAlertsDraft((prev) => ({ ...prev, buttonRw: e.target.value }))}
                      style={{ width: '100%', fontSize: '0.86rem' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                      Subscribed Message (English)
                    </label>
                    <input
                      type="text"
                      className="input"
                      value={alertsDraft.successEn}
                      onChange={(e) => setAlertsDraft((prev) => ({ ...prev, successEn: e.target.value }))}
                      style={{ width: '100%', fontSize: '0.86rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '4px', color: isDark ? '#94a3b8' : '#64748b' }}>
                      Subscribed Message (Kinyarwanda)
                    </label>
                    <input
                      type="text"
                      className="input"
                      value={alertsDraft.successRw}
                      onChange={(e) => setAlertsDraft((prev) => ({ ...prev, successRw: e.target.value }))}
                      style={{ width: '100%', fontSize: '0.86rem' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: '10px', marginTop: '4px' }}>
                  <button
                    type="button"
                    onClick={() => setIsEditingAlerts(false)}
                    className="btn btn-secondary btn-sm"
                  >
                    {isRw ? 'Hagarika' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    <Save size={14} />
                    <span>{isRw ? 'Bika Impinduka' : 'Save Changes'}</span>
                  </button>
                </div>
              </form>
            ) : newsroomConfig.newsletterEnabled === false ? (
              <div style={{ color: isDark ? '#94a3b8' : '#64748b', fontSize: '0.88rem', fontWeight: 600 }}>
                {isRw
                  ? 'Agasanduku ko kwakira amatangazo kahishwe ku rubuga (Admin gusa ni we ukabona).'
                  : 'Alerts box is currently hidden from public visitors (visible to admins only).'}
              </div>
            ) : (
              <>
                <Mail size={28} color={isDark ? '#38bdf8' : '#0284c7'} style={{ margin: '0 auto 10px auto' }} />
                <h3 style={{ fontSize: '1.45rem', fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a', marginBottom: '6px' }}>
                  {newsletterTitleText}
                </h3>
                <p style={{ color: isDark ? '#94a3b8' : '#475569', fontSize: '0.92rem', maxWidth: '500px', margin: '0 auto 20px auto' }}>
                  {newsletterSubtitleText}
                </p>

                {subscribed ? (
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '10px 20px',
                      borderRadius: '999px',
                      background: 'rgba(5, 150, 105, 0.1)',
                      border: '1px solid rgba(5, 150, 105, 0.3)',
                      color: isDark ? '#34d399' : '#059669',
                      fontWeight: 700,
                      fontSize: '0.88rem',
                    }}
                  >
                    <CheckCircle2 size={16} />
                    <span>{newsletterSuccessLabel}</span>
                  </div>
                ) : (
                  <form onSubmit={handleNewsletterSubmit} style={{ display: 'flex', gap: '10px', maxWidth: '480px', margin: '0 auto', flexWrap: 'wrap' }}>
                    <input
                      type="email"
                      required
                      placeholder={newsletterPlaceholderText}
                      value={newsletterEmail}
                      onChange={(e) => setNewsletterEmail(e.target.value)}
                      className="input"
                      style={{ flex: 1, minWidth: 'min(100%, 220px)' }}
                    />
                    <button
                      type="submit"
                      className="btn btn-primary"
                      style={{ padding: '10px 22px', fontWeight: 700, borderRadius: 'var(--radius-lg)' }}
                    >
                      <span>{newsletterButtonLabel}</span>
                      <ArrowRight size={15} />
                    </button>
                  </form>
                )}
              </>
            )}
          </div>
        </section>
      )}

      <Footer />
    </div>
  );
};
