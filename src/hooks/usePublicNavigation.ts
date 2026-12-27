import { useState, useEffect, useCallback, useMemo } from 'react';
import type { PublicNavTabConfig, PlatformEnvironmentConfig } from '../features/settings/types';
import { DEFAULT_PUBLIC_NAV_TABS } from '../features/settings/hooks/useAdminSettingsData';
import {
  getPlatformConfigSnapshot,
  subscribePlatformConfig,
  persistPlatformConfigToLocal,
} from '../utils/platformConfigStore';

/**
 * Robustly reconciles configured tabs with default definitions.
 * Preserves custom isEnabled (whether true or false) and custom ordering.
 */
function reconcileTabs(configuredTabs?: PublicNavTabConfig[] | null): PublicNavTabConfig[] {
  if (!Array.isArray(configuredTabs) || configuredTabs.length === 0) {
    return DEFAULT_PUBLIC_NAV_TABS;
  }

  const result: PublicNavTabConfig[] = [];

  // 1. First add all configured tabs that exist in defaults, preserving admin order and flags
  configuredTabs.forEach((custom) => {
    const def = DEFAULT_PUBLIC_NAV_TABS.find((d) => d.id === custom.id);
    if (def) {
      result.push({
        ...def,
        ...custom,
        isEnabled: custom.isEnabled !== false, // Explicitly boolean
      });
    }
  });

  // 2. Ensure any missing default tabs are appended
  DEFAULT_PUBLIC_NAV_TABS.forEach((def) => {
    if (!result.some((t) => t.id === def.id)) {
      result.push({ ...def });
    }
  });

  return result.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

/**
 * Hook to manage public navigation tabs visibility and route access.
 * Uses the shared in-memory platformConfigStore so route transitions are instant.
 */
export function usePublicNavigation() {
  const [tabs, setTabs] = useState<PublicNavTabConfig[]>(() => {
    const snapshot = getPlatformConfigSnapshot();
    return reconcileTabs(snapshot.publicNavTabs);
  });

  useEffect(() => {
    return subscribePlatformConfig((config) => {
      if (Array.isArray(config.publicNavTabs) && config.publicNavTabs.length > 0) {
        setTabs(reconcileTabs(config.publicNavTabs));
      }
    });
  }, []);

  const visibleTabs = useMemo(() => {
    return tabs
      .filter((tab) => tab.isEnabled !== false)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, [tabs]);

  const isTabVisible = useCallback(
    (tabId: string) => {
      const target = tabs.find((t) => t.id === tabId || t.path === tabId);
      return target ? target.isEnabled !== false : false;
    },
    [tabs]
  );

  const toggleTab = useCallback((tabId: string, isEnabled: boolean) => {
    setTabs((prev) => {
      const updated = prev.map((t) => (t.id === tabId ? { ...t, isEnabled } : t));
      try {
        const currentConfig = getPlatformConfigSnapshot();
        const nextConfig: PlatformEnvironmentConfig = {
          ...currentConfig,
          publicNavTabs: updated,
        };
        persistPlatformConfigToLocal(nextConfig);
        window.dispatchEvent(
          new CustomEvent('sifo_platform_config_updated', { detail: nextConfig })
        );

        try {
          const ch = new BroadcastChannel('sifo_platform_sync');
          ch.postMessage({ publicNavTabs: updated });
          ch.close();
        } catch {}

        if (import.meta.env.DEV) {
          fetch('/platform-settings-sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(nextConfig),
          }).catch(console.error);
        }
      } catch (err) {
        console.error('Failed to persist nav tab toggle:', err);
      }
      return updated;
    });
  }, []);

  return {
    tabs,
    visibleTabs,
    isTabVisible,
    toggleTab,
  };
}

export default usePublicNavigation;
