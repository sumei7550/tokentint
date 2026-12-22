import { APP_URLS } from '../config';
import { getEntitlement } from './storage';

const ANONYMOUS_ID_KEY = 'analyticsAnonymousId';
const REQUEST_TIMEOUT_MS = 3000;

export const extEvents = {
  popupOpen: 'ext_popup_open',
  pickSuccess: 'ext_pick_success',
  pickError: 'ext_pick_error',
  extractSuccess: 'ext_extract_success',
  extractError: 'ext_extract_error',
  copyColor: 'ext_copy_color',
  addToProject: 'ext_add_to_project',
  export: 'ext_export',
  projectAction: 'ext_project_action',
  upgradeClick: 'ext_upgrade_click',
  licenseVerify: 'ext_license_verify'
} as const;

export type ExtensionEventName = (typeof extEvents)[keyof typeof extEvents];

type AnalyticsProperties = Record<string, string | number | boolean | undefined>;

function getDeviceProperties(): Record<string, string> {
  const userAgent = navigator.userAgent;
  const browserMatch = userAgent.match(/(?:Chrome|Chromium)\/(\d+)/);
  const os = userAgent.includes('Windows')
    ? 'Windows'
    : userAgent.includes('Mac OS')
      ? 'macOS'
      : userAgent.includes('CrOS')
        ? 'ChromeOS'
        : userAgent.includes('Android')
          ? 'Android'
          : userAgent.includes('Linux')
            ? 'Linux'
            : 'Unknown';

  return {
    '$os': os,
    '$browser': 'Chrome',
    '$browser_version': browserMatch?.[1] || 'Unknown',
    '$device': 'Chrome Extension'
  };
}

async function getAnonymousId(): Promise<string> {
  const stored = await chrome.storage.local.get(ANONYMOUS_ID_KEY);
  if (typeof stored[ANONYMOUS_ID_KEY] === 'string') return stored[ANONYMOUS_ID_KEY];

  const anonymousId = crypto.randomUUID();
  await chrome.storage.local.set({ [ANONYMOUS_ID_KEY]: anonymousId });
  return anonymousId;
}

function bucketCount(count: number): string {
  if (count <= 0) return '0';
  if (count <= 5) return '1-5';
  if (count <= 10) return '6-10';
  return '11+';
}

export { bucketCount };

export function trackExtensionEvent(event: ExtensionEventName, properties: AnalyticsProperties = {}): void {
  void (async () => {
    try {
      const [anonymousId, entitlement] = await Promise.all([
        getAnonymousId(),
        getEntitlement()
      ]);
      const manifest = chrome.runtime.getManifest();
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

      await fetch(APP_URLS.analytics, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event,
          distinct_id: anonymousId,
          properties: {
            app_version: manifest.version,
            locale: chrome.i18n.getUILanguage(),
            environment: APP_URLS.analytics.includes('localhost') ? 'development' : 'production',
            platform: 'extension',
            product: 'tokentint',
            ...getDeviceProperties(),
            tier: entitlement.isPro ? 'pro' : 'free',
            ...properties
          }
        }),
        signal: controller.signal
      });
      clearTimeout(timeout);
    } catch {
      // Analytics must never interrupt a user action or surface an error.
    }
  })();
}
