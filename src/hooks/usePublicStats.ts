import { useState, useEffect } from 'react';
import type { PublicStatsConfig } from '../features/settings/types';
import { DEFAULT_PUBLIC_STATS } from '../features/settings/hooks/useAdminSettingsData';
import { getPlatformConfigSnapshot, subscribePlatformConfig } from '../utils/platformConfigStore';

/**
 * Hook to retrieve and subscribe to real-time Homepage Stats & Metrics
 * configured by the System Administrator in Platform Settings.
 */
export function usePublicStats(): PublicStatsConfig {
  const [statsConfig, setStatsConfig] = useState<PublicStatsConfig>(() => {
    const snapshot = getPlatformConfigSnapshot();
    return snapshot.publicStats
      ? { ...DEFAULT_PUBLIC_STATS, ...snapshot.publicStats }
      : DEFAULT_PUBLIC_STATS;
  });

  useEffect(() => {
    return subscribePlatformConfig((config) => {
      if (config.publicStats) {
        setStatsConfig({ ...DEFAULT_PUBLIC_STATS, ...config.publicStats });
      }
    });
  }, []);

  return statsConfig;
}
