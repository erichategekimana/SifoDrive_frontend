import { useState, useEffect } from 'react';
import type { PublicSchoolProgramConfig } from '../features/settings/types';
import {
  DEFAULT_PUBLIC_SCHOOL_PROGRAM,
  DEFAULT_SCHOOL_PROGRAM_BOTTOM_STRIP,
  DEFAULT_SCHOOL_PROGRAM_JOURNEY,
  DEFAULT_SCHOOL_PROGRAM_SPONSORS_PARTNERS,
} from '../features/settings/hooks/useAdminSettingsData';
import { useTranslation } from '../context/I18nContext';
import { getPlatformConfigSnapshot, subscribePlatformConfig } from '../utils/platformConfigStore';

const mergeSchoolProgramConfig = (incoming?: Partial<PublicSchoolProgramConfig>): PublicSchoolProgramConfig => {
  if (!incoming) return DEFAULT_PUBLIC_SCHOOL_PROGRAM;
  return {
    ...DEFAULT_PUBLIC_SCHOOL_PROGRAM,
    ...incoming,
    slides: (incoming.slides && incoming.slides.length > 0)
      ? incoming.slides
      : DEFAULT_PUBLIC_SCHOOL_PROGRAM.slides,
    bottomStrip: {
      ...DEFAULT_SCHOOL_PROGRAM_BOTTOM_STRIP,
      ...(incoming.bottomStrip || {}),
    },
    pillars: (incoming.pillars && incoming.pillars.length > 0)
      ? incoming.pillars
      : DEFAULT_PUBLIC_SCHOOL_PROGRAM.pillars,
    journeySection: {
      ...DEFAULT_SCHOOL_PROGRAM_JOURNEY,
      ...(incoming.journeySection || {}),
    },
    sponsorsPartners: {
      ...DEFAULT_SCHOOL_PROGRAM_SPONSORS_PARTNERS,
      ...(incoming.sponsorsPartners || {}),
      items: (incoming.sponsorsPartners?.items && incoming.sponsorsPartners.items.length > 0)
        ? incoming.sponsorsPartners.items
        : ((incoming.sponsorsPartners?.sponsors || incoming.sponsorsPartners?.partners)
            ? [...(incoming.sponsorsPartners.sponsors || []), ...(incoming.sponsorsPartners.partners || [])]
            : (DEFAULT_SCHOOL_PROGRAM_SPONSORS_PARTNERS.items || [])),
    },
  };
};

/**
 * Hook to retrieve and subscribe in real-time to School Program page settings,
 * independent background controls, and looping hero video/slideshow configured by Admin.
 */
export function usePublicSchoolProgram() {
  const { language } = useTranslation();
  const isRw = language === 'rw';

  const [schoolProgramConfig, setSchoolProgramConfig] = useState<PublicSchoolProgramConfig>(() => {
    const snapshot = getPlatformConfigSnapshot();
    return mergeSchoolProgramConfig(snapshot.publicSchoolProgram);
  });

  useEffect(() => {
    return subscribePlatformConfig((config) => {
      if (config.publicSchoolProgram) {
        setSchoolProgramConfig(mergeSchoolProgramConfig(config.publicSchoolProgram));
      }
    });
  }, []);

  return { schoolProgramConfig, isRw };
}
