import { useState, useEffect } from 'react';
import type { PublicContactConfig, PublicLegalConfig } from '../features/settings/types';
import { DEFAULT_PUBLIC_CONTACT, DEFAULT_PUBLIC_LEGAL } from '../features/settings/hooks/useAdminSettingsData';
import { useTranslation } from '../context/I18nContext';
import { getPlatformConfigSnapshot, subscribePlatformConfig } from '../utils/platformConfigStore';

/**
 * Hook to retrieve and subscribe to real-time Contact & Support and Legal & Regulatory details
 * configured by the System Administrator in Platform Settings.
 */
export function usePublicFooter() {
  const { language, t } = useTranslation();
  const isRw = language === 'rw';

  const [contactConfig, setContactConfig] = useState<PublicContactConfig>(() => {
    const snapshot = getPlatformConfigSnapshot();
    return snapshot.publicContact
      ? { ...DEFAULT_PUBLIC_CONTACT, ...snapshot.publicContact }
      : DEFAULT_PUBLIC_CONTACT;
  });

  const [legalConfig, setLegalConfig] = useState<PublicLegalConfig>(() => {
    const snapshot = getPlatformConfigSnapshot();
    return snapshot.publicLegal
      ? { ...DEFAULT_PUBLIC_LEGAL, ...snapshot.publicLegal }
      : DEFAULT_PUBLIC_LEGAL;
  });

  useEffect(() => {
    return subscribePlatformConfig((config) => {
      if (config.publicContact) {
        setContactConfig({ ...DEFAULT_PUBLIC_CONTACT, ...config.publicContact });
      }
      if (config.publicLegal) {
        setLegalConfig({ ...DEFAULT_PUBLIC_LEGAL, ...config.publicLegal });
      }
    });
  }, []);

  const contact = {
    address: isRw
      ? (contactConfig.addressRw || contactConfig.address || t('footer.kigaliAddress'))
      : (contactConfig.address || t('footer.kigaliAddress')),
    phone: contactConfig.phone || t('footer.supportPhone'),
    email: contactConfig.email || t('footer.supportEmail'),
    description: isRw
      ? (contactConfig.brandDescriptionRw || contactConfig.brandDescription || t('footer.desc'))
      : (contactConfig.brandDescription || t('footer.desc')),
  };

  const legal = {
    privacyPolicy: isRw
      ? (legalConfig.privacyPolicyRw || legalConfig.privacyPolicy || t('footer.privacyPolicy'))
      : (legalConfig.privacyPolicy || t('footer.privacyPolicy')),
    termsAndConditions: isRw
      ? (legalConfig.termsAndConditionsRw || legalConfig.termsAndConditions || t('footer.termsAndConditions'))
      : (legalConfig.termsAndConditions || t('footer.termsAndConditions')),
    cookies: isRw
      ? (legalConfig.cookiesRw || legalConfig.cookies || t('footer.cookies'))
      : (legalConfig.cookies || t('footer.cookies')),
    privacyPolicyContent: isRw
      ? (legalConfig.privacyPolicyContentRw || DEFAULT_PUBLIC_LEGAL.privacyPolicyContentRw)
      : (legalConfig.privacyPolicyContent || DEFAULT_PUBLIC_LEGAL.privacyPolicyContent),
    termsAndConditionsContent: isRw
      ? (legalConfig.termsAndConditionsContentRw || DEFAULT_PUBLIC_LEGAL.termsAndConditionsContentRw)
      : (legalConfig.termsAndConditionsContent || DEFAULT_PUBLIC_LEGAL.termsAndConditionsContent),
  };

  return { contact, legal, contactConfig, legalConfig };
}
