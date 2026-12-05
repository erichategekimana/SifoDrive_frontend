import { useState, useEffect, useMemo } from 'react';
import type { PublicNewsroomConfig, NewsArticle } from '../features/settings/types';
import {
  DEFAULT_PUBLIC_NEWSROOM,
  DEFAULT_NEWSROOM_ARTICLES,
  DEFAULT_NEWSROOM_CATEGORIES,
} from '../features/settings/hooks/useAdminSettingsData';
import { useTranslation } from '../context/I18nContext';
import { getPlatformConfigSnapshot, subscribePlatformConfig } from '../utils/platformConfigStore';

const LEGACY_CATEGORY_MAP: Record<string, string> = {
  law: 'publications',
  police: 'press_release',
  safety: 'gallery',
  tech: 'notices',
  general: 'notices',
};

const mergeNewsroomConfig = (incoming?: Partial<PublicNewsroomConfig>): PublicNewsroomConfig => {
  if (!incoming) return DEFAULT_PUBLIC_NEWSROOM;
  const resolvedCategories =
    incoming.categories && Array.isArray(incoming.categories) && incoming.categories.length > 0
      ? incoming.categories
      : DEFAULT_NEWSROOM_CATEGORIES;
  const validCategoryIds = new Set(resolvedCategories.map((c) => c.id));
  const rawArticles =
    incoming.articles && Array.isArray(incoming.articles) && incoming.articles.length > 0
      ? incoming.articles
      : DEFAULT_PUBLIC_NEWSROOM.articles;
  const normalizedArticles = rawArticles.map((art) => {
    if (validCategoryIds.has(art.category)) return art;
    const mapped = LEGACY_CATEGORY_MAP[art.category];
    return {
      ...art,
      category: mapped && validCategoryIds.has(mapped) ? mapped : resolvedCategories[0].id,
    };
  });

  return {
    ...DEFAULT_PUBLIC_NEWSROOM,
    ...incoming,
    heroBadge: {
      ...DEFAULT_PUBLIC_NEWSROOM.heroBadge!,
      ...(incoming.heroBadge || {}),
    },
    heroTitle: {
      ...DEFAULT_PUBLIC_NEWSROOM.heroTitle!,
      ...(incoming.heroTitle || {}),
    },
    heroSubtitle: {
      ...DEFAULT_PUBLIC_NEWSROOM.heroSubtitle!,
      ...(incoming.heroSubtitle || {}),
    },
    newsletterTitle: {
      ...DEFAULT_PUBLIC_NEWSROOM.newsletterTitle!,
      ...(incoming.newsletterTitle || {}),
    },
    newsletterSubtitle: {
      ...DEFAULT_PUBLIC_NEWSROOM.newsletterSubtitle!,
      ...(incoming.newsletterSubtitle || {}),
    },
    newsletterPlaceholder: {
      ...DEFAULT_PUBLIC_NEWSROOM.newsletterPlaceholder!,
      ...(incoming.newsletterPlaceholder || {}),
    },
    newsletterButtonText: {
      ...DEFAULT_PUBLIC_NEWSROOM.newsletterButtonText!,
      ...(incoming.newsletterButtonText || {}),
    },
    newsletterSuccessText: {
      ...DEFAULT_PUBLIC_NEWSROOM.newsletterSuccessText!,
      ...(incoming.newsletterSuccessText || {}),
    },
    newsletterEnabled: incoming.newsletterEnabled !== false,
    categories: resolvedCategories,
    articles: normalizedArticles,
    comments: Array.isArray(incoming.comments) ? incoming.comments : [],
  };
};

/**
 * Hook to retrieve and subscribe in real-time to Newsroom page bulletins,
 * traffic law articles, and police exam advisories configured by Training/System Admin.
 */
export function usePublicNewsroom() {
  const { language } = useTranslation();
  const isRw = language === 'rw';

  const [newsroomConfig, setNewsroomConfig] = useState<PublicNewsroomConfig>(() => {
    const snapshot = getPlatformConfigSnapshot();
    return mergeNewsroomConfig(snapshot.publicNewsroom);
  });

  useEffect(() => {
    return subscribePlatformConfig((config) => {
      if (config.publicNewsroom) {
        setNewsroomConfig(mergeNewsroomConfig(config.publicNewsroom));
      }
    });
  }, []);

  const articles: NewsArticle[] = useMemo(() => {
    return (newsroomConfig.articles || DEFAULT_NEWSROOM_ARTICLES).filter(
      (a) => a.isPublished !== false
    );
  }, [newsroomConfig.articles]);

  const featuredArticles: NewsArticle[] = useMemo(() => {
    return articles.filter((a) => Boolean(a.isFeatured));
  }, [articles]);

  return {
    newsroomConfig,
    categories: newsroomConfig.categories || DEFAULT_NEWSROOM_CATEGORIES,
    articles,
    featuredArticles,
    rawArticles: newsroomConfig.articles || DEFAULT_NEWSROOM_ARTICLES,
    comments: newsroomConfig.comments || [],
    isRw,
  };
}
