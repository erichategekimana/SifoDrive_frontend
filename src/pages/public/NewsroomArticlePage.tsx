import React, { useState, useEffect, useMemo } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  Calendar,
  User,
  ArrowLeft,
  Pin,
  MessageSquare,
  CheckCircle2,
} from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { PublicPageBackground } from '../../components/layout/PublicPageBackground';
import { useTheme } from '../../context/ThemeContext';
import { usePublicNewsroom } from '../../hooks/usePublicNewsroom';
import type { NewsArticleComment } from '../../features/settings/types';
import {
  getPlatformConfigSnapshot,
  persistPlatformConfigToLocal,
} from '../../utils/platformConfigStore';

export const NewsroomArticlePage: React.FC = () => {
  const { articleId } = useParams<{ articleId: string }>();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const { articles, comments, isRw } = usePublicNewsroom();

  const [commentText, setCommentText] = useState('');
  const [commentName, setCommentName] = useState('');
  const [commentEmail, setCommentEmail] = useState('');
  const [commentError, setCommentError] = useState('');
  const [commentSubmitted, setCommentSubmitted] = useState(false);

  const article = articles.find((a) => a.id === articleId);

  const visibleComments = useMemo(() => {
    if (!article) return [];
    return comments.filter(
      (c) => c.articleId === article.id && c.status === 'approved'
    );
  }, [comments, article]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setCommentSubmitted(false);
    setCommentError('');
  }, [articleId]);

  const handleClearCommentForm = () => {
    setCommentText('');
    setCommentName('');
    setCommentEmail('');
    setCommentError('');
  };

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!article) return;

    const content = commentText.trim();
    const authorName = commentName.trim();
    const authorEmail = commentEmail.trim();

    if (!content || !authorName || !authorEmail) {
      setCommentError(
        isRw
          ? 'Uzuza igitekerezo, amazina na email.'
          : 'Please fill in your comment, name, and email.'
      );
      return;
    }

    const newComment: NewsArticleComment = {
      id: `comment-${Date.now()}`,
      articleId: article.id,
      authorName,
      authorEmail: '', // Never expose commenter email in public static platform-config.json
      content,
      createdAt: new Date().toISOString().split('T')[0],
      status: 'pending',
    };

    try {
      const snapshot = getPlatformConfigSnapshot();
      const existingNewsroom = snapshot.publicNewsroom || { articles };
      const existingComments = Array.isArray(existingNewsroom.comments)
        ? existingNewsroom.comments
        : [];
      const nextNewsroom = {
        ...existingNewsroom,
        comments: [newComment, ...existingComments],
      };
      const nextConfig = {
        ...snapshot,
        publicNewsroom: nextNewsroom,
      };
      persistPlatformConfigToLocal(nextConfig);
      window.dispatchEvent(
        new CustomEvent('sifo_platform_config_updated', { detail: nextConfig })
      );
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
      console.warn('Failed to save comment', err);
      setCommentError(
        isRw
          ? 'Ntibyakunze kohereza igitekerezo. Ongera ugerageze.'
          : 'Failed to submit comment. Please try again.'
      );
      return;
    }

    handleClearCommentForm();
    setCommentSubmitted(true);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
      }}
    >
      <PublicPageBackground />
      <Navbar />

      <main
        style={{
          flex: 1,
          position: 'relative',
          zIndex: 1,
          padding: 'clamp(24px, 5vw, 40px) clamp(14px, 4vw, 24px) clamp(48px, 7vw, 72px) clamp(14px, 4vw, 24px)',
          maxWidth: '1240px',
          margin: '0 auto',
          width: '100%',
        }}
      >
        <div style={{ marginBottom: '20px' }}>
          <button
            type="button"
            onClick={() => navigate('/newsroom')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              background: 'transparent',
              border: 'none',
              padding: '6px 0',
              cursor: 'pointer',
              fontSize: '0.9rem',
              fontWeight: 700,
              color: isDark ? '#38bdf8' : '#0284c7',
            }}
          >
            <ArrowLeft size={16} />
            <span>{isRw ? 'Subira kuri Newsroom' : 'Back to Newsroom'}</span>
          </button>
        </div>

        {!article ? (
          <div
            style={{
              borderRadius: '24px',
              padding: '48px 32px',
              textAlign: 'center',
              background: isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(255, 255, 255, 0.96)',
              border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #e2e8f0',
              boxShadow: isDark ? '0 20px 45px rgba(0, 0, 0, 0.45)' : '0 12px 32px rgba(15, 23, 42, 0.06)',
            }}
          >
            <h1 style={{ fontSize: '1.4rem', fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a', marginBottom: '10px' }}>
              {isRw ? 'Inkuru ntiyabonetse' : 'Article not found'}
            </h1>
            <Link to="/newsroom" className="btn btn-primary btn-sm">
              {isRw ? 'Reba izindi nkuru' : 'Browse Newsroom'}
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '28px', alignItems: 'flex-start' }}>
            <div style={{ flex: '1 1 680px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '28px' }}>
              <article
                style={{
                  borderRadius: '24px',
                  overflow: 'hidden',
                  background: isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.98)',
                  border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(226, 232, 240, 0.95)',
                  boxShadow: isDark ? '0 20px 45px rgba(0, 0, 0, 0.5)' : '0 14px 36px rgba(15, 23, 42, 0.07)',
                }}
              >
                {article.coverImageUrl && (
                  <div style={{ width: '100%', aspectRatio: '16 / 9', maxHeight: '460px', overflow: 'hidden', background: isDark ? '#0f172a' : '#f1f5f9' }}>
                    <img
                      src={article.coverImageUrl}
                      alt={isRw ? article.title.rw : article.title.en}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  </div>
                )}

                <div style={{ padding: 'clamp(24px, 4vw, 44px)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
                    {article.isFeatured && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          padding: '4px 12px',
                          borderRadius: '999px',
                          background: 'rgba(5, 150, 105, 0.12)',
                          color: isDark ? '#34d399' : '#059669',
                          border: '1px solid rgba(5, 150, 105, 0.25)',
                          textTransform: 'uppercase',
                          letterSpacing: '0.04em',
                        }}
                      >
                        <Pin size={12} />
                        <span>{isRw ? 'Inkuru Nyamukuru' : 'Headline'}</span>
                      </span>
                    )}

                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem', color: isDark ? '#94a3b8' : '#64748b' }}>
                      <Calendar size={14} />
                      <span>{article.date}</span>
                    </div>
                  </div>

                  <h1
                    style={{
                      fontSize: 'clamp(1.6rem, 3.2vw, 2.35rem)',
                      fontWeight: 800,
                      color: isDark ? '#ffffff' : '#0f172a',
                      lineHeight: 1.25,
                      letterSpacing: '-0.02em',
                      marginBottom: '16px',
                    }}
                  >
                    {isRw ? article.title.rw : article.title.en}
                  </h1>

                  {article.author && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        marginBottom: '24px',
                        paddingBottom: '16px',
                        borderBottom: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0',
                      }}
                    >
                      <User size={15} color={isDark ? '#38bdf8' : '#0284c7'} />
                      <span style={{ fontSize: '0.88rem', fontWeight: 600, color: isDark ? '#cbd5e1' : '#334155' }}>
                        {article.author}
                      </span>
                    </div>
                  )}

                  <div
                    style={{
                      fontSize: '1.02rem',
                      fontWeight: 600,
                      color: isDark ? '#e2e8f0' : '#0f172a',
                      lineHeight: 1.65,
                      marginBottom: '24px',
                      padding: '16px 20px',
                      borderRadius: '14px',
                      background: isDark ? 'rgba(2, 132, 199, 0.08)' : '#f8fafc',
                      borderLeft: '4px solid #0284c7',
                    }}
                  >
                    {isRw ? article.summary.rw : article.summary.en}
                  </div>

                  {article.blocks && article.blocks.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                      {article.blocks.map((block) => {
                        if (block.type === 'text') {
                          const text = (isRw ? block.content.rw : block.content.en) || block.content.en || block.content.rw;
                          if (!text) return null;
                          return (
                            <div
                              key={block.id}
                              style={{
                                fontSize: '1rem',
                                color: isDark ? '#cbd5e1' : '#334155',
                                lineHeight: 1.8,
                                whiteSpace: 'pre-line',
                                overflowWrap: 'anywhere',
                                wordBreak: 'break-word',
                              }}
                            >
                              {text}
                            </div>
                          );
                        }

                        const caption = (isRw ? block.caption?.rw : block.caption?.en) || block.caption?.en || block.caption?.rw;
                        const ytMatch = block.url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
                        const vimeoMatch = block.url.match(/vimeo\.com\/(\d+)/);
                        const embedUrl = ytMatch
                          ? `https://www.youtube.com/embed/${ytMatch[1]}`
                          : vimeoMatch
                          ? `https://player.vimeo.com/video/${vimeoMatch[1]}`
                          : null;

                        return (
                          <figure key={block.id} style={{ margin: 0 }}>
                            {block.type === 'image' ? (
                              <img
                                src={block.url}
                                alt={caption || (isRw ? article.title.rw : article.title.en)}
                                loading="lazy"
                                decoding="async"
                                style={{
                                  width: '100%',
                                  maxHeight: '480px',
                                  objectFit: 'cover',
                                  borderRadius: '14px',
                                  display: 'block',
                                }}
                              />
                            ) : embedUrl ? (
                              <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0, borderRadius: '14px', overflow: 'hidden' }}>
                                <iframe
                                  src={embedUrl}
                                  title={caption || 'Article video'}
                                  loading="lazy"
                                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                  allowFullScreen
                                  style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 'none' }}
                                />
                              </div>
                            ) : (
                              <video
                                controls
                                preload="metadata"
                                src={block.url}
                                style={{ width: '100%', maxHeight: '480px', borderRadius: '14px', display: 'block', background: '#000' }}
                              />
                            )}
                            {caption && (
                              <figcaption style={{ fontSize: '0.82rem', color: isDark ? '#94a3b8' : '#64748b', marginTop: '8px' }}>
                                {caption}
                              </figcaption>
                            )}
                          </figure>
                        );
                      })}
                    </div>
                  ) : (
                    <>
                      {article.media && article.media.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '24px' }}>
                          {article.media.map((item) => {
                            const ytMatch = item.url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
                            const vimeoMatch = item.url.match(/vimeo\.com\/(\d+)/);
                            const embedUrl = ytMatch
                              ? `https://www.youtube.com/embed/${ytMatch[1]}`
                              : vimeoMatch
                              ? `https://player.vimeo.com/video/${vimeoMatch[1]}`
                              : null;

                            return (
                              <figure key={item.id} style={{ margin: 0 }}>
                                {item.type === 'image' ? (
                                  <img
                                    src={item.url}
                                    alt={item.caption || (isRw ? article.title.rw : article.title.en)}
                                    loading="lazy"
                                    decoding="async"
                                    style={{
                                      width: '100%',
                                      maxHeight: '480px',
                                      objectFit: 'cover',
                                      borderRadius: '14px',
                                      display: 'block',
                                    }}
                                  />
                                ) : embedUrl ? (
                                  <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0, borderRadius: '14px', overflow: 'hidden' }}>
                                    <iframe
                                      src={embedUrl}
                                      title={item.caption || 'Article video'}
                                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                      allowFullScreen
                                      style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 'none' }}
                                    />
                                  </div>
                                ) : (
                                  <video
                                    controls
                                    preload="none"
                                    src={item.url}
                                    style={{ width: '100%', maxHeight: '480px', borderRadius: '14px', display: 'block', background: '#000' }}
                                  />
                                )}
                                {item.caption && (
                                  <figcaption style={{ fontSize: '0.82rem', color: isDark ? '#94a3b8' : '#64748b', marginTop: '8px' }}>
                                    {item.caption}
                                  </figcaption>
                                )}
                              </figure>
                            );
                          })}
                        </div>
                      )}

                      <div
                        style={{
                          fontSize: '1rem',
                          color: isDark ? '#cbd5e1' : '#334155',
                          lineHeight: 1.8,
                          whiteSpace: 'pre-line',
                          overflowWrap: 'anywhere',
                          wordBreak: 'break-word',
                        }}
                      >
                        {(isRw ? article.content?.rw : article.content?.en) ||
                          (isRw ? article.summary.rw : article.summary.en)}
                      </div>
                    </>
                  )}
                </div>
              </article>

              {/* Separate Comments / Ideas Section */}
              <section
                style={{
                  borderRadius: '24px',
                  padding: 'clamp(22px, 3vw, 32px)',
                  background: isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.98)',
                  border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(226, 232, 240, 0.95)',
                  boxShadow: isDark ? '0 20px 45px rgba(0, 0, 0, 0.45)' : '0 14px 36px rgba(15, 23, 42, 0.06)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                  <MessageSquare size={20} color={isDark ? '#38bdf8' : '#0284c7'} />
                  <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a' }}>
                    {isRw ? 'Ibitekerezo' : 'Comments'}
                  </h2>
                  <span style={{ fontSize: '0.9rem', fontWeight: 700, color: isDark ? '#94a3b8' : '#64748b' }}>
                    {visibleComments.length}
                  </span>
                </div>

                {commentSubmitted && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '12px 16px',
                      borderRadius: '12px',
                      marginBottom: '18px',
                      background: 'rgba(5, 150, 105, 0.1)',
                      border: '1px solid rgba(5, 150, 105, 0.25)',
                      color: isDark ? '#34d399' : '#059669',
                      fontSize: '0.88rem',
                      fontWeight: 600,
                    }}
                  >
                    <CheckCircle2 size={16} />
                    <span>
                      {isRw
                        ? 'Igitekerezo cyawe cyoherejwe.'
                        : 'Comment submitted.'}
                    </span>
                  </div>
                )}

                <form onSubmit={handleSubmitComment} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '6px', color: isDark ? '#e2e8f0' : '#0f172a' }}>
                      {isRw ? 'Igitekerezo cyawe' : 'Your comment or idea'} <span style={{ color: isDark ? '#f87171' : '#dc2626' }}>*</span>
                    </label>
                    <textarea
                      className="input"
                      rows={4}
                      maxLength={1000}
                      value={commentText}
                      onChange={(e) => {
                        setCommentText(e.target.value);
                        if (commentError) setCommentError('');
                      }}
                      placeholder={isRw ? 'Andika hano' : 'Write here...'}
                      style={{ width: '100%', resize: 'vertical', fontSize: '0.9rem' }}
                    />
                    <div style={{ textAlign: 'right', fontSize: '0.75rem', color: isDark ? '#94a3b8' : '#64748b', marginTop: '4px' }}>
                      {commentText.length} / 1000
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))', gap: '12px' }}>
                    <div style={{ minWidth: 0 }}>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '6px', color: isDark ? '#e2e8f0' : '#0f172a' }}>
                        {isRw ? 'Amazina' : 'Name'} <span style={{ color: isDark ? '#f87171' : '#dc2626' }}>*</span>
                      </label>
                      <input
                        type="text"
                        className="input"
                        value={commentName}
                        onChange={(e) => {
                          setCommentName(e.target.value);
                          if (commentError) setCommentError('');
                        }}
                        style={{ width: '100%', fontSize: '0.9rem' }}
                      />
                    </div>

                    <div style={{ minWidth: 0 }}>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '6px', color: isDark ? '#e2e8f0' : '#0f172a' }}>
                        Email <span style={{ color: isDark ? '#f87171' : '#dc2626' }}>*</span>
                      </label>
                      <input
                        type="email"
                        className="input"
                        value={commentEmail}
                        onChange={(e) => {
                          setCommentEmail(e.target.value);
                          if (commentError) setCommentError('');
                        }}
                        style={{ width: '100%', fontSize: '0.9rem' }}
                      />
                      <div style={{ fontSize: '0.74rem', color: isDark ? '#94a3b8' : '#64748b', marginTop: '4px' }}>
                        {isRw
                          ? 'Imeri yawe ntigaragara ku rubuga. Ikoreshwa mu kugenzura gusa.'
                          : 'Your email will not be published.'}
                      </div>
                    </div>
                  </div>

                  {commentError && (
                    <div style={{ fontSize: '0.82rem', fontWeight: 600, color: isDark ? '#f87171' : '#dc2626' }}>
                      {commentError}
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', flexWrap: 'wrap', gap: '14px', paddingTop: '4px' }}>
                    <button
                      type="button"
                      onClick={handleClearCommentForm}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '0.88rem',
                        fontWeight: 700,
                        color: isDark ? '#cbd5e1' : '#334155',
                        padding: '8px 12px',
                      }}
                    >
                      {isRw ? 'Reka' : 'Clear'}
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      style={{
                        background: '#0284c7',
                        borderColor: '#0284c7',
                        color: '#ffffff',
                        padding: '10px 20px',
                        fontSize: '0.88rem',
                        fontWeight: 700,
                      }}
                    >
                      {isRw ? 'Ohereza igitekerezo' : 'Submit Comment'}
                    </button>
                  </div>
                </form>

                {visibleComments.length > 0 && (
                  <div
                    style={{
                      marginTop: '24px',
                      paddingTop: '20px',
                      borderTop: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                    }}
                  >
                    {visibleComments.map((c) => (
                      <div
                        key={c.id}
                        style={{
                          padding: '14px 16px',
                          borderRadius: '14px',
                          background: isDark ? 'rgba(30, 41, 59, 0.55)' : '#f8fafc',
                          border: isDark ? '1px solid rgba(255, 255, 255, 0.06)' : '1px solid #e2e8f0',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', marginBottom: '6px', gap: '8px' }}>
                          <span style={{ fontSize: '0.86rem', fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a' }}>
                            {c.authorName}
                          </span>
                          <span style={{ fontSize: '0.74rem', color: isDark ? '#94a3b8' : '#64748b' }}>
                            {c.createdAt}
                          </span>
                        </div>
                        <p style={{ margin: 0, fontSize: '0.9rem', color: isDark ? '#cbd5e1' : '#334155', lineHeight: 1.6, whiteSpace: 'pre-line', overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
                          {c.content}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* Right Sidebar: More Stories */}
            {articles.filter((a) => a.id !== article.id).length > 0 && (
              <aside
                style={{
                  flex: '1 1 300px',
                  minWidth: 'min(100%, 280px)',
                  width: '100%',
                  borderRadius: '24px',
                  padding: 'clamp(18px, 3vw, 24px)',
                  background: isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.98)',
                  border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(226, 232, 240, 0.95)',
                  boxShadow: isDark ? '0 20px 45px rgba(0, 0, 0, 0.45)' : '0 14px 36px rgba(15, 23, 42, 0.06)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px',
                }}
              >
                <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a' }}>
                  {isRw ? 'Izindi Nkuru' : 'More Stories'}
                </h2>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {articles
                    .filter((a) => a.id !== article.id)
                    .slice(0, 5)
                    .map((other) => (
                      <Link
                        key={other.id}
                        to={`/newsroom/${encodeURIComponent(other.id)}`}
                        style={{
                          display: 'flex',
                          gap: '12px',
                          alignItems: 'center',
                          textDecoration: 'none',
                          padding: '10px',
                          borderRadius: '14px',
                          background: isDark ? 'rgba(30, 41, 59, 0.55)' : '#f8fafc',
                          border: isDark ? '1px solid rgba(255,255,255,0.06)' : '1px solid #e2e8f0',
                        }}
                      >
                        {other.coverImageUrl && (
                          <img
                            src={other.coverImageUrl}
                            alt={isRw ? other.title.rw : other.title.en}
                            loading="lazy"
                            decoding="async"
                            style={{
                              width: '76px',
                              height: '52px',
                              objectFit: 'cover',
                              borderRadius: '8px',
                              flexShrink: 0,
                            }}
                          />
                        )}
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div
                            style={{
                              fontSize: '0.84rem',
                              fontWeight: 700,
                              color: isDark ? '#f1f5f9' : '#0f172a',
                              lineHeight: 1.35,
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden',
                            }}
                          >
                            {isRw ? other.title.rw : other.title.en}
                          </div>
                          <div style={{ fontSize: '0.74rem', color: isDark ? '#94a3b8' : '#64748b', marginTop: '4px' }}>
                            {other.date}
                          </div>
                        </div>
                      </Link>
                    ))}
                </div>
              </aside>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};
