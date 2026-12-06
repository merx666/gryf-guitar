/**
 * Lightweight, privacy-safe first-party analytics helper for Gryf (Umami).
 * Proxied through /t/script.js and /t/api/send to preserve COOP/COEP cross-origin isolation.
 * Never logs audio buffers, user files, or PII.
 */

export const GRYF_UMAMI_WEBSITE_ID = '279a2752-cdfd-4603-a556-f9dcf86e66d3';

export type AnalyticsValue = string | number | boolean;
export type AnalyticsPayload = Record<string, AnalyticsValue>;

interface UmamiApi {
  track: (eventName: string, data?: AnalyticsPayload) => void;
}

declare global {
  interface Window {
    umami?: UmamiApi;
  }
}

const pendingEvents: Array<{ name: string; data?: AnalyticsPayload }> = [];
const sessionSent = new Set<string>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let flushAttempts = 0;
let umamiBooted = false;

export function ensureUmamiLoaded(): void {
  if (umamiBooted || typeof window === 'undefined' || typeof document === 'undefined') return;
  const host = window.location.hostname;
  if (!host || host === 'localhost' || host === '127.0.0.1' || host === '::1') return;
  if (document.querySelector('script[data-website-id]')) {
    umamiBooted = true;
    return;
  }
  umamiBooted = true;
  const script = document.createElement('script');
  script.defer = true;
  script.src = '/t/script.js';
  script.dataset.websiteId = GRYF_UMAMI_WEBSITE_ID;
  document.head.appendChild(script);
}

function flushPending(): void {
  flushTimer = null;
  if (typeof window === 'undefined') return;
  const tracker = window.umami?.track;
  if (typeof tracker === 'function') {
    while (pendingEvents.length > 0) {
      const next = pendingEvents.shift();
      if (!next) break;
      try {
        tracker(next.name, next.data);
      } catch {
        // Never allow analytics errors to affect audio or canvas rendering
      }
    }
    flushAttempts = 0;
    return;
  }
  if (flushAttempts >= 25 || pendingEvents.length === 0) {
    pendingEvents.length = 0;
    flushAttempts = 0;
    return;
  }
  flushAttempts++;
  flushTimer = setTimeout(flushPending, 200);
}

export function trackEvent(name: string, data?: AnalyticsPayload): void {
  if (typeof window === 'undefined') return;
  ensureUmamiLoaded();
  try {
    const tracker = window.umami?.track;
    if (typeof tracker === 'function') {
      tracker(name, data);
      return;
    }
    if (pendingEvents.length < 20) {
      pendingEvents.push({ name, data });
    }
    if (flushTimer === null) {
      flushTimer = setTimeout(flushPending, 150);
    }
  } catch {
    // Ignore runtime analytics exceptions
  }
}

export function trackOncePerSession(sessionKey: string, name: string, data?: AnalyticsPayload): void {
  if (typeof window === 'undefined') return;
  const fullKey = `gryf_evt_${sessionKey}`;
  if (sessionSent.has(fullKey)) return;
  try {
    if (window.sessionStorage.getItem(fullKey) === '1') {
      sessionSent.add(fullKey);
      return;
    }
    window.sessionStorage.setItem(fullKey, '1');
  } catch {
    // Ignore storage unavailability
  }
  sessionSent.add(fullKey);
  trackEvent(name, data);
}
