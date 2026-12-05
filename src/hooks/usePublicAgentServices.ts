import { useState, useEffect } from 'react';
import type { PublicAgentServicesConfig } from '../features/settings/types';
import {
  DEFAULT_PUBLIC_AGENT_SERVICES,
  DEFAULT_AGENT_SERVICES_BOOKING_FORM,
} from '../features/settings/hooks/useAdminSettingsData';
import { useTranslation } from '../context/I18nContext';
import { getPlatformConfigSnapshot, subscribePlatformConfig } from '../utils/platformConfigStore';

const mergeAgentServicesConfig = (incoming?: Partial<PublicAgentServicesConfig>): PublicAgentServicesConfig => {
  if (!incoming) return DEFAULT_PUBLIC_AGENT_SERVICES;
  return {
    ...DEFAULT_PUBLIC_AGENT_SERVICES,
    ...incoming,
    bookingForm: {
      ...DEFAULT_AGENT_SERVICES_BOOKING_FORM,
      ...(incoming.bookingForm || {}),
    },
  };
};

/**
 * Hook to retrieve and subscribe to real-time Agent Services settings
 * and 'How It Works & Booking Steps' configured by the System Administrator in Platform Settings.
 */
export function usePublicAgentServices() {
  const { language } = useTranslation();
  const isRw = language === 'rw';

  const [agentServicesConfig, setAgentServicesConfig] = useState<PublicAgentServicesConfig>(() => {
    const snapshot = getPlatformConfigSnapshot();
    return mergeAgentServicesConfig(snapshot.publicAgentServices);
  });

  useEffect(() => {
    return subscribePlatformConfig((config) => {
      if (config.publicAgentServices) {
        setAgentServicesConfig(mergeAgentServicesConfig(config.publicAgentServices));
      }
    });
  }, []);

  return { agentServicesConfig, isRw };
}
