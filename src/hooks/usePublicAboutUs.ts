import { useState, useEffect } from 'react';
import type { PublicAboutUsConfig } from '../features/settings/types';
import { DEFAULT_PUBLIC_ABOUT_US } from '../features/settings/hooks/useAdminSettingsData';
import { useTranslation } from '../context/I18nContext';
import { getPlatformConfigSnapshot, subscribePlatformConfig } from '../utils/platformConfigStore';

/**
 * Hook to retrieve and subscribe to real-time About Us and Who We Are copy
 * configured by the System Administrator in Platform Settings.
 */
export function usePublicAboutUs() {
  const { language, t } = useTranslation();
  const isRw = language === 'rw';

  const [aboutUsConfig, setAboutUsConfig] = useState<PublicAboutUsConfig>(() => {
    const snapshot = getPlatformConfigSnapshot();
    return snapshot.publicAboutUs
      ? { ...DEFAULT_PUBLIC_ABOUT_US, ...snapshot.publicAboutUs }
      : DEFAULT_PUBLIC_ABOUT_US;
  });

  useEffect(() => {
    return subscribePlatformConfig((config) => {
      if (config.publicAboutUs) {
        setAboutUsConfig({ ...DEFAULT_PUBLIC_ABOUT_US, ...config.publicAboutUs });
      }
    });
  }, []);

  const title = isRw
    ? (aboutUsConfig.aboutUsTitleRw || t('landing.aboutUsTitle'))
    : (aboutUsConfig.aboutUsTitle || t('landing.aboutUsTitle'));

  const subtitle = isRw
    ? (aboutUsConfig.aboutUsSubtitleRw || t('landing.aboutUsSubtitle'))
    : (aboutUsConfig.aboutUsSubtitle || t('landing.aboutUsSubtitle'));

  const whoWeAreTitle = isRw
    ? (aboutUsConfig.whoWeAreTitleRw || t('landing.whoWeAreTitle'))
    : (aboutUsConfig.whoWeAreTitle || t('landing.whoWeAreTitle'));

  const whoWeAreDesc = isRw
    ? (aboutUsConfig.whoWeAreDescRw || t('landing.whoWeAreDesc'))
    : (aboutUsConfig.whoWeAreDesc || t('landing.whoWeAreDesc'));

  return {
    aboutUsConfig,
    title,
    subtitle,
    whoWeAreTitle,
    whoWeAreDesc,
  };
}
