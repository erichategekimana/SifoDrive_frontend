import type { PlatformEnvironmentConfig } from '../features/settings/types';
import { DEFAULT_PLATFORM_CONFIG } from '../features/settings/hooks/useAdminSettingsData';

export const PLATFORM_CONFIG_STORAGE_KEY = 'sifo_admin_settings_platform_config';

type ConfigListener = (config: PlatformEnvironmentConfig) => void;

let memoryCache: PlatformEnvironmentConfig | null = null;
let inflightRequest: Promise<PlatformEnvironmentConfig | null> | null = null;
let lastFetchedAt = 0;
const FETCH_TTL_MS = import.meta.env.DEV ? 30_000 : 300_000; // 30s dev / 5m prod cache TTL across route navigations
const listeners = new Set<ConfigListener>();
let listenersInitialized = false;

/**
 * Sanitizes legacy oversized inline base64 media strings that previously bloated
 * localStorage and platform-config.json to 4.3+ MB.
 */
function sanitizeOversizedConfig(raw: PlatformEnvironmentConfig): {
  cleaned: PlatformEnvironmentConfig;
  wasModified: boolean;
} {
  let wasModified = false;
  const next: PlatformEnvironmentConfig = { ...raw };

  if (
    next.publicSchoolProgram?.videoUrl &&
    next.publicSchoolProgram.videoUrl.startsWith('data:video/')
  ) {
    next.publicSchoolProgram = {
      ...next.publicSchoolProgram,
      videoUrl: '/uploads/school-program/school_program_hero_video.mp4',
    };
    wasModified = true;
  }

  if (
    next.publicBackground?.imageDataUrl &&
    next.publicBackground.imageDataUrl.startsWith('data:image/') &&
    next.publicBackground.imageDataUrl.length > 50_000
  ) {
    next.publicBackground = {
      ...next.publicBackground,
      imageDataUrl: '/uploads/school-program/public_page_bg.jpg',
    };
    wasModified = true;
  }

  return { cleaned: next, wasModified };
}

/**
 * Safely writes the platform config to localStorage without throwing on quota limits.
 */
export function persistPlatformConfigToLocal(config: PlatformEnvironmentConfig): void {
  const { cleaned } = sanitizeOversizedConfig(config);
  memoryCache = cleaned;
  try {
    localStorage.setItem(PLATFORM_CONFIG_STORAGE_KEY, JSON.stringify(cleaned));
  } catch (err) {
    console.warn('Could not write platform config to localStorage:', err);
  }
}

/**
 * Synchronously returns the current platform configuration from memory cache,
 * reading from localStorage only once per browser session.
 */
export function getPlatformConfigSnapshot(): PlatformEnvironmentConfig {
  if (memoryCache) {
    return memoryCache;
  }

  try {
    const rawStr = localStorage.getItem(PLATFORM_CONFIG_STORAGE_KEY);
    if (rawStr) {
      const parsed = JSON.parse(rawStr) as PlatformEnvironmentConfig;
      if (parsed && typeof parsed === 'object') {
        const { cleaned, wasModified } = sanitizeOversizedConfig({
          ...DEFAULT_PLATFORM_CONFIG,
          ...parsed,
        });
        memoryCache = cleaned;
        if (wasModified) {
          try {
            localStorage.setItem(PLATFORM_CONFIG_STORAGE_KEY, JSON.stringify(cleaned));
          } catch {}
        }
        return memoryCache;
      }
    }
  } catch (err) {
    console.warn('Failed to parse platform config from localStorage:', err);
  }

  memoryCache = DEFAULT_PLATFORM_CONFIG;
  return memoryCache;
}

function notifyListeners(config: PlatformEnvironmentConfig): void {
  listeners.forEach((listener) => {
    try {
      listener(config);
    } catch (err) {
      console.warn('Error in platformConfig listener:', err);
    }
  });
}

function initGlobalListeners(): void {
  if (listenersInitialized || typeof window === 'undefined') return;
  listenersInitialized = true;

  window.addEventListener('sifo_platform_config_updated', (e: Event) => {
    try {
      const customEv = e as CustomEvent<PlatformEnvironmentConfig>;
      if (customEv?.detail && typeof customEv.detail === 'object') {
        const current = getPlatformConfigSnapshot();
        const merged: PlatformEnvironmentConfig = {
          ...current,
          ...customEv.detail,
        };
        const { cleaned } = sanitizeOversizedConfig(merged);
        memoryCache = cleaned;
        notifyListeners(cleaned);
      }
    } catch {}
  });

  window.addEventListener('storage', (e: StorageEvent) => {
    if (e.key === PLATFORM_CONFIG_STORAGE_KEY && e.newValue) {
      try {
        const parsed = JSON.parse(e.newValue) as PlatformEnvironmentConfig;
        if (parsed && typeof parsed === 'object') {
          const current = getPlatformConfigSnapshot();
          const { cleaned } = sanitizeOversizedConfig({ ...current, ...parsed });
          memoryCache = cleaned;
          notifyListeners(cleaned);
        }
      } catch {}
    }
  });

  try {
    if ('BroadcastChannel' in window) {
      const bc = new BroadcastChannel('sifo_platform_sync');
      bc.onmessage = (event) => {
        if (event?.data && typeof event.data === 'object') {
          const current = getPlatformConfigSnapshot();
          const { cleaned } = sanitizeOversizedConfig({
            ...current,
            ...event.data,
          });
          memoryCache = cleaned;
          notifyListeners(cleaned);
        }
      };
    }
  } catch {}
}

/**
 * Fetches a single JSON endpoint with an abort timeout and strict JSON content-type check.
 */
async function fetchJsonEndpoint(url: string, timeoutMs = 4000): Promise<PlatformEnvironmentConfig | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return null;
    }
    const data = await res.json();
    if (data && typeof data === 'object' && Object.keys(data).length > 0) {
      return data as PlatformEnvironmentConfig;
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Saves one section to the persistent backend API (`/api/v1/auth/config/admin/<section_key>/`)
 * so admin edits persist in production across all devices and browsers.
 */
export async function savePlatformConfigSection(
  sectionKey: string,
  data: unknown
): Promise<boolean> {
  try {
    const token =
      localStorage.getItem('sifo_access_token') ||
      sessionStorage.getItem('sifo_access_token') ||
      '';
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    const apiBase = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');
    const res = await fetch(`${apiBase}/auth/config/admin/${encodeURIComponent(sectionKey)}/`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ data }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Deduplicated, cached fetcher: loads live config from the backend API
 * (`/api/v1/auth/config/public/`) and falls back to `/platform-config.json`
 * as the offline seed.
 */
export function ensurePlatformConfigLoaded(force = false): Promise<PlatformEnvironmentConfig | null> {
  const now = Date.now();
  if (!force && lastFetchedAt > 0 && now - lastFetchedAt < FETCH_TTL_MS && memoryCache) {
    return Promise.resolve(memoryCache);
  }

  if (inflightRequest) {
    return inflightRequest;
  }

  inflightRequest = (async () => {
    try {
      let serverData: PlatformEnvironmentConfig | null = null;

      // 1. Primary source: live PostgreSQL-backed public config API
      const apiBase = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');
      const apiPayload = await fetchJsonEndpoint(`${apiBase}/auth/config/public/`);
      if (apiPayload && typeof apiPayload === 'object') {
        const inner = (apiPayload as any).data;
        if (inner && typeof inner === 'object' && Object.keys(inner).length > 0) {
          serverData = inner as PlatformEnvironmentConfig;
        }
      }

      // 2. Fallback: Vite dev sync or static offline seed `/platform-config.json`
      if (!serverData && import.meta.env.DEV) {
        serverData = await fetchJsonEndpoint('/platform-settings-sync');
      }
      if (!serverData) {
        serverData = await fetchJsonEndpoint('/platform-config.json');
      }

      if (serverData) {
        const current = getPlatformConfigSnapshot();
        const { cleaned } = sanitizeOversizedConfig({
          ...current,
          ...serverData,
        });
        memoryCache = cleaned;
        lastFetchedAt = Date.now();
        persistPlatformConfigToLocal(cleaned);
        notifyListeners(cleaned);
        return cleaned;
      }
      return memoryCache;
    } finally {
      inflightRequest = null;
    }
  })();

  return inflightRequest;
}

/**
 * Subscribes a React hook to platform configuration updates and triggers
 * a single shared background sync if needed.
 */
export function subscribePlatformConfig(listener: ConfigListener): () => void {
  initGlobalListeners();
  listeners.add(listener);
  ensurePlatformConfigLoaded();

  return () => {
    listeners.delete(listener);
  };
}

