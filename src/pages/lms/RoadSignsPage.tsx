import React, { useEffect, useState, useMemo } from 'react';
import { Search, BookOpen, Signpost, X, FileText } from 'lucide-react';
import { HttpClient } from '../../core/api/HttpClient';
import { ResponseCache } from '../../core/api/ResponseCache';
import { Spinner } from '../../components/common/Spinner';
import { Navbar } from '../../components/layout/Navbar';
import { useTranslation } from '../../context/I18nContext';

interface TrafficSignRecord {
  id: string;
  code: string;
  category: string;
  name_rw?: string;
  name_en?: string;
  description_rw?: string;
  description_en?: string;
  image?: string | null;
  image_path?: string | null;
  source_page?: number | null;
}

interface GazetteArticleSummary {
  id: string;
  article_number: number;
  article_code: string;
  article_label: string;
  part_title?: string;
  chapter_title?: string;
  title: string;
  source_page?: number | null;
}

interface GazetteArticleDetail extends GazetteArticleSummary {
  content: string;
  section_title?: string;
}

const SIGN_IMAGE_VERSION = 'v20261207';

const resolveImageSrc = (sign: TrafficSignRecord): string | null => {
  const raw = (sign.image || sign.image_path || '').trim();
  if (!raw) return null;
  const base =
    raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('/')
      ? raw
      : `/media/${raw}`;
  const sep = base.includes('?') ? '&' : '?';
  return `${base}${sep}v=${SIGN_IMAGE_VERSION}`;
};

export const RoadSignsPage: React.FC = () => {
  const { language } = useTranslation();
  const isRw = language === 'rw';

  const [activeTab, setActiveTab] = useState<'signs' | 'igazeti'>('signs');

  // Road Signs state (real DB data only)
  const [signs, setSigns] = useState<TrafficSignRecord[]>([]);
  const [loadingSigns, setLoadingSigns] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Igazeti Articles state (real DB data only)
  const [articles, setArticles] = useState<GazetteArticleSummary[]>([]);
  const [loadingArticles, setLoadingArticles] = useState(false);
  const [articlesLoaded, setArticlesLoaded] = useState(false);
  const [articleSearch, setArticleSearch] = useState('');
  const [selectedArticle, setSelectedArticle] = useState<GazetteArticleDetail | null>(null);
  const [loadingArticleDetail, setLoadingArticleDetail] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoadingSigns(true);
    ResponseCache.getInstance()
      .getOrFetch(
        'traffic-law:signs:v2',
        async () => {
          const all: TrafficSignRecord[] = [];
          let nextUrl: string | null = '/api/v1/traffic-law/signs/?page_size=100';
          let guard = 0;
          while (nextUrl && guard < 10) {
            guard += 1;
            const res: any = await HttpClient.getInstance().get<any>(nextUrl);
            const batch = res?.data?.results || res?.results || res?.data || res;
            if (Array.isArray(batch)) {
              all.push(...batch);
            }
            const nextRaw: string | null = res?.next || res?.data?.next || null;
            if (nextRaw && typeof nextRaw === 'string') {
              try {
                const parsed = new URL(nextRaw, window.location.origin);
                nextUrl = `${parsed.pathname}${parsed.search}`;
              } catch {
                nextUrl = null;
              }
            } else {
              nextUrl = null;
            }
          }

          if (all.length > 0) return all;

          // Fallback to LMS road-signs table if traffic_law signs are not seeded yet
          const lmsRes = await HttpClient.getInstance().get<any>('/api/v1/lms/road-signs/?page_size=200');
          const lmsRaw = lmsRes?.data?.results || lmsRes?.results || lmsRes?.data || lmsRes;
          if (!Array.isArray(lmsRaw)) return [];
          return lmsRaw.map((item: any): TrafficSignRecord => ({
            id: String(item.id),
            code: item.sign_code || item.code || '',
            category: item.category || 'WARNING',
            name_rw: item.name_rw || item.name || '',
            name_en: item.name_en || item.name || '',
            description_rw: item.description_kinyarwanda || item.description_rw || item.description || '',
            description_en: item.description_en || item.description || '',
            image: item.image || null,
          }));
        },
        60_000
      )
      .then((list) => {
        if (mounted) setSigns(list);
      })
      .catch(() => {
        if (mounted) setSigns([]);
      })
      .finally(() => {
        if (mounted) setLoadingSigns(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (activeTab !== 'igazeti' || articlesLoaded) return;
    let mounted = true;
    setLoadingArticles(true);
    ResponseCache.getInstance()
      .getOrFetch(
        'traffic-law:articles',
        async () => {
          const res = await HttpClient.getInstance().get<any>('/api/v1/traffic-law/articles/?page_size=60');
          const raw = res?.data?.results || res?.results || res?.data || res;
          return Array.isArray(raw) ? raw : [];
        },
        60_000
      )
      .then((list) => {
        if (mounted) {
          setArticles(list);
          setArticlesLoaded(true);
        }
      })
      .catch(() => {
        if (mounted) setArticles([]);
      })
      .finally(() => {
        if (mounted) setLoadingArticles(false);
      });

    return () => {
      mounted = false;
    };
  }, [activeTab, articlesLoaded]);

  const openArticle = async (article: GazetteArticleSummary) => {
    setLoadingArticleDetail(true);
    const lookup = encodeURIComponent(article.article_code || article.id);
    try {
      const detail = await ResponseCache.getInstance().getOrFetch(
        `traffic-law:article:${lookup}`,
        async () => {
          const res = await HttpClient.getInstance().get<any>(`/api/v1/traffic-law/articles/${lookup}/`);
          return res?.data || res;
        },
        60_000
      );
      setSelectedArticle(detail);
    } catch {
      setSelectedArticle({ ...article, content: '' });
    } finally {
      setLoadingArticleDetail(false);
    }
  };

  // Strict single-language short category labels
  const categories = isRw
    ? [
        { key: 'ALL', label: 'Yose' },
        { key: 'WARNING', label: 'Ibiburira' },
        { key: 'PRIORITY', label: 'Ubutambike' },
        { key: 'PROHIBITORY', label: 'Ibibuza' },
        { key: 'MANDATORY', label: 'Ibitegeka' },
        { key: 'INFORMATORY', label: 'Ibiyobora' },
      ]
    : [
        { key: 'ALL', label: 'All' },
        { key: 'WARNING', label: 'Warning' },
        { key: 'PRIORITY', label: 'Priority' },
        { key: 'PROHIBITORY', label: 'Prohibitory' },
        { key: 'MANDATORY', label: 'Mandatory' },
        { key: 'INFORMATORY', label: 'Informatory' },
      ];

  const getSignName = (sign: TrafficSignRecord): string => {
    if (isRw) return (sign.name_rw || sign.name_en || sign.code).trim();
    return (sign.name_en || sign.name_rw || sign.code).trim();
  };

  const getSignDesc = (sign: TrafficSignRecord): string => {
    if (isRw) return (sign.description_rw || sign.description_en || '').trim();
    return (sign.description_en || sign.description_rw || '').trim();
  };

  const filteredSigns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return signs.filter((sign) => {
      if (activeCategory !== 'ALL' && sign.category !== activeCategory) return false;
      if (!q) return true;
      return (
        getSignName(sign).toLowerCase().includes(q) ||
        getSignDesc(sign).toLowerCase().includes(q) ||
        (sign.code || '').toLowerCase().includes(q)
      );
    });
  }, [signs, activeCategory, searchQuery, isRw]);

  const filteredArticles = useMemo(() => {
    const q = articleSearch.trim().toLowerCase();
    if (!q) return articles;
    return articles.filter(
      (a) =>
        (a.title || '').toLowerCase().includes(q) ||
        (a.article_label || '').toLowerCase().includes(q) ||
        (a.chapter_title || '').toLowerCase().includes(q)
    );
  }, [articles, articleSearch]);

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--canvas-bg-root, #F4F6F9)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Navbar />
      <div style={{ width: '100%', padding: 'clamp(18px, 4vw, 28px) clamp(14px, 4vw, 24px) 48px' }}>
      <div style={{ maxWidth: '1160px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Clean Minimal Header + Tab Switcher */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: '16px',
          paddingBottom: '14px',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div>
          <h1 style={{ fontSize: 'clamp(1.35rem, 2.5vw, 1.7rem)', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
            {isRw ? 'Isomero ry\'Ibyapa n\'Igazeti' : 'Road Signs & Gazette'}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0 0' }}>
            {isRw
              ? 'Ibyapa byo mu muhanda n\'ingingo z\'Igazeti ya Leta.'
              : 'Official traffic signs and Gazette law articles.'}
          </p>
        </div>

        {/* Clean Monochrome Tabs */}
        <div
          style={{
            display: 'inline-flex',
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-medium)',
            borderRadius: '10px',
            padding: '3px',
            gap: '4px',
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab('signs')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 14px',
              borderRadius: '7px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.84rem',
              fontWeight: 700,
              background: activeTab === 'signs' ? '#0f172a' : 'transparent',
              color: activeTab === 'signs' ? '#ffffff' : 'var(--text-secondary)',
            }}
          >
            <Signpost size={15} />
            <span>{isRw ? 'Ibyapa' : 'Road Signs'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('igazeti')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 14px',
              borderRadius: '7px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.84rem',
              fontWeight: 700,
              background: activeTab === 'igazeti' ? '#0f172a' : 'transparent',
              color: activeTab === 'igazeti' ? '#ffffff' : 'var(--text-secondary)',
            }}
          >
            <BookOpen size={15} />
            <span>{isRw ? 'Igazeti' : 'Gazette'}</span>
          </button>
        </div>
      </div>

      {/* TAB 1: ROAD SIGNS */}
      {activeTab === 'signs' && (
        <>
          {/* Filter + Search Row */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {categories.map((cat) => {
                const active = activeCategory === cat.key;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setActiveCategory(cat.key)}
                    style={{
                      padding: '6px 13px',
                      borderRadius: '999px',
                      border: '1px solid',
                      borderColor: active ? '#0f172a' : 'var(--border-medium)',
                      background: active ? '#0f172a' : 'var(--bg-surface)',
                      color: active ? '#ffffff' : 'var(--text-secondary)',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <div style={{ position: 'relative', minWidth: 0, width: '100%', maxWidth: '280px', flex: '1 1 220px' }}>
              <Search size={15} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isRw ? 'Shakisha icyapa...' : 'Search signs...'}
                style={{
                  width: '100%',
                  padding: '8px 12px 8px 34px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-medium)',
                  background: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  boxSizing: 'border-box',
                }}
              />
            </div>
          </div>

          {loadingSigns ? (
            <div style={{ padding: '48px 0', display: 'flex', justifyContent: 'center' }}>
              <Spinner message={isRw ? 'Birimo gupakurura ibyapa...' : 'Loading road signs...'} />
            </div>
          ) : filteredSigns.length === 0 ? (
            <div
              className="card"
              style={{
                padding: '48px 20px',
                textAlign: 'center',
                borderRadius: '12px',
                border: '1px solid var(--border-subtle)',
                background: 'var(--bg-surface)',
                color: 'var(--text-muted)',
                fontSize: '0.9rem',
              }}
            >
              {isRw ? 'Nta byapa bibonetse.' : 'No road signs found.'}
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(260px, 100%), 1fr))',
                gap: '14px',
              }}
            >
              {filteredSigns.map((sign) => {
                const imgSrc = resolveImageSrc(sign);
                const desc = getSignDesc(sign);
                return (
                  <div
                    key={sign.id}
                    className="card"
                    style={{
                      padding: '16px',
                      borderRadius: '12px',
                      border: '1px solid var(--border-subtle)',
                      background: 'var(--bg-surface)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                    }}
                  >
                    {/* Sign Image or Code Box */}
                    <div
                      style={{
                        height: '110px',
                        borderRadius: '8px',
                        background: 'var(--bg-surface-elevated)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '10px',
                        position: 'relative',
                      }}
                    >
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={getSignName(sign)}
                          loading="lazy"
                          style={{ maxHeight: '88px', maxWidth: '100%', objectFit: 'contain', display: 'block' }}
                        />
                      ) : (
                        <span style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                          {sign.code}
                        </span>
                      )}
                      {sign.code && (
                        <span
                          style={{
                            position: 'absolute',
                            top: '8px',
                            right: '8px',
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            fontFamily: 'monospace',
                            color: 'var(--text-muted)',
                            background: 'var(--bg-surface)',
                            border: '1px solid var(--border-subtle)',
                            padding: '2px 6px',
                            borderRadius: '4px',
                          }}
                        >
                          {sign.code}
                        </span>
                      )}
                    </div>

                    <div>
                      <div style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35 }}>
                        {getSignName(sign)}
                      </div>
                      {desc && (
                        <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: '6px 0 0 0' }}>
                          {desc}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* TAB 2: IGAZETI (OFFICIAL GAZETTE ARTICLES) */}
      {activeTab === 'igazeti' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ position: 'relative', maxWidth: '360px' }}>
            <Search size={15} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={articleSearch}
              onChange={(e) => setArticleSearch(e.target.value)}
              placeholder={isRw ? 'Shakisha ingingo mu Igazeti...' : 'Search Gazette articles...'}
              style={{
                width: '100%',
                padding: '8px 12px 8px 34px',
                borderRadius: '8px',
                border: '1px solid var(--border-medium)',
                background: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {loadingArticles ? (
            <div style={{ padding: '48px 0', display: 'flex', justifyContent: 'center' }}>
              <Spinner message={isRw ? 'Birimo gupakurura Igazeti...' : 'Loading Gazette articles...'} />
            </div>
          ) : filteredArticles.length === 0 ? (
            <div
              className="card"
              style={{
                padding: '48px 20px',
                textAlign: 'center',
                borderRadius: '12px',
                border: '1px solid var(--border-subtle)',
                background: 'var(--bg-surface)',
                color: 'var(--text-muted)',
                fontSize: '0.9rem',
              }}
            >
              {isRw ? 'Nta ngingo z\'Igazeti zibonetse.' : 'No Gazette articles found.'}
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(300px, 100%), 1fr))', gap: '12px' }}>
              {filteredArticles.map((art) => (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => openArticle(art)}
                  className="card"
                  style={{
                    padding: '16px',
                    borderRadius: '12px',
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-surface)',
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <FileText size={13} />
                      <span>{art.article_label || `Ingingo ${art.article_number}`}</span>
                    </span>
                    {art.source_page && (
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                        p. {art.source_page}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35 }}>
                    {art.title}
                  </div>
                  {art.chapter_title && (
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                      {art.chapter_title}
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Gazette Article Reader Modal */}
      {(selectedArticle || loadingArticleDetail) && (
        <div
          onClick={() => !loadingArticleDetail && setSelectedArticle(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="card"
            style={{
              width: '100%',
              maxWidth: '680px',
              maxHeight: '85vh',
              overflowY: 'auto',
              padding: 'clamp(16px, 4vw, 24px)',
              borderRadius: '14px',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-medium)',
            }}
          >
            {loadingArticleDetail ? (
              <div style={{ padding: '32px', display: 'flex', justifyContent: 'center' }}>
                <Spinner message={isRw ? 'Gufungura ingingo...' : 'Loading article...'} />
              </div>
            ) : selectedArticle ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '14px' }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                      {selectedArticle.article_label}
                      {selectedArticle.source_page ? ` • p. ${selectedArticle.source_page}` : ''}
                    </div>
                    <h2 style={{ fontSize: '1.15rem', fontWeight: 800, margin: '4px 0 0 0', color: 'var(--text-primary)', overflowWrap: 'anywhere' }}>
                      {selectedArticle.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    aria-label="Close article"
                    onClick={() => setSelectedArticle(null)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', flexShrink: 0, padding: '4px' }}
                  >
                    <X size={20} />
                  </button>
                </div>
                <div
                  style={{
                    fontSize: '0.9rem',
                    lineHeight: 1.7,
                    color: 'var(--text-primary)',
                    whiteSpace: 'pre-wrap',
                    overflowWrap: 'anywhere',
                    paddingTop: '12px',
                    borderTop: '1px solid var(--border-subtle)',
                  }}
                >
                  {selectedArticle.content || (isRw ? 'Nta bisobanuro bibonetse.' : 'No content available.')}
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}
      </div>
      </div>
    </div>
  );
};
