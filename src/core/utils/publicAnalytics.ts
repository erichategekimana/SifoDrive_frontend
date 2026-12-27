/**
 * Cookie-free, privacy-preserving public page analytics tracker.
 * Uses an anonymous random session ID in sessionStorage (cleared when the tab closes).
 * Stores NO cookies, NO IP addresses, and NO personally identifiable information.
 */

const SESSION_KEY_STORAGE = 'sifo_anon_pub_sid';

function getAnonSessionKey(): string {
  try {
    let key = sessionStorage.getItem(SESSION_KEY_STORAGE);
    if (!key) {
      key =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `s_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem(SESSION_KEY_STORAGE, key);
    }
    return key;
  } catch {
    return `s_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }
}

function detectDeviceType(): 'mobile' | 'tablet' | 'desktop' {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth;
  if (w < 768) return 'mobile';
  if (w < 1024) return 'tablet';
  return 'desktop';
}

function sendEvent(payload: {
  event_type: 'PAGE_VIEW' | 'TAB_CLICK' | 'CTA_CLICK';
  page_path: string;
  target_label?: string;
  language?: string;
}): void {
  if (typeof window === 'undefined') return;
  try {
    const body = JSON.stringify({
      event_type: payload.event_type,
      page_path: payload.page_path,
      target_label: payload.target_label || '',
      session_key: getAnonSessionKey(),
      device_type: detectDeviceType(),
      language: payload.language === 'rw' ? 'rw' : 'en',
      referrer: document.referrer ? document.referrer.slice(0, 255) : '',
    });

    fetch('/api/v1/auth/analytics/track/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Non-blocking: never interrupt UX if tracking fails
  }
}

let lastTrackedPath = '';
let lastTrackedAt = 0;

export function trackPublicPageView(pagePath: string, language?: string): void {
  const clean = (pagePath || '/').split('?')[0];
  if (
    clean.startsWith('/admin') ||
    clean.startsWith('/dashboard') ||
    clean.startsWith('/tutor') ||
    clean.startsWith('/agent') ||
    clean.startsWith('/reviewer') ||
    clean.startsWith('/courses')
  ) {
    return;
  }
  const now = Date.now();
  if (clean === lastTrackedPath && now - lastTrackedAt < 1500) {
    return;
  }
  lastTrackedPath = clean;
  lastTrackedAt = now;
  sendEvent({ event_type: 'PAGE_VIEW', page_path: clean, language });
}

export function trackPublicInteraction(
  label: string,
  eventType: 'TAB_CLICK' | 'CTA_CLICK' = 'TAB_CLICK',
  language?: string
): void {
  if (!label || typeof window === 'undefined') return;
  sendEvent({
    event_type: eventType,
    page_path: window.location.pathname || '/',
    target_label: label.slice(0, 120),
    language,
  });
}
