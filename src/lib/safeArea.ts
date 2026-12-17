/**
 * Synchronizes `--fc-safe-top` and `--fc-safe-bottom` CSS custom properties so
 * headers, onboarding bars, and bottom navigation never hide behind the mobile
 * status bar (clock / camera cutout / battery) or Android gesture bar.
 *
 * Handles both:
 * 1. Browsers / WebViews where `env(safe-area-inset-top)` reports real pixels.
 * 2. Android 15+ edge-to-edge Capacitor WebViews where `env(safe-area-inset-top)`
 *    erroneously reports `0px` even though the WebView spans behind the status bar.
 */
export function syncSafeAreaInsets(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const root = document.documentElement;
  const host = document.body || root;

  const probe = document.createElement('div');
  probe.style.cssText =
    'position:fixed;top:0;left:0;width:0;height:0;' +
    'padding-top:env(safe-area-inset-top,0px);' +
    'padding-bottom:env(safe-area-inset-bottom,0px);' +
    'visibility:hidden;pointer-events:none;';
  host.appendChild(probe);

  const computed = window.getComputedStyle(probe);
  const envTop = parseFloat(computed.paddingTop) || 0;
  const envBottom = parseFloat(computed.paddingBottom) || 0;
  probe.remove();

  const ua = navigator.userAgent || '';
  const isAndroid = /Android/i.test(ua);
  const cap = (window as { Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string } })
    .Capacitor;
  const isCapNative = Boolean(cap?.isNativePlatform?.());
  const isCapAndroid =
    cap?.getPlatform?.() === 'android' ||
    (isAndroid && (isCapNative || /;\s*wv\)/i.test(ua) || (location.hostname === 'localhost' && location.protocol === 'https:')));

  if (envTop > 0) {
    root.style.setProperty('--fc-safe-top', `${Math.ceil(envTop)}px`);
  } else if (isCapAndroid) {
    // Clears status bar clock, battery, and camera cutout/pill on Android 15+ edge-to-edge WebViews
    root.style.setProperty('--fc-safe-top', '46px');
  } else {
    root.style.setProperty('--fc-safe-top', '0px');
  }

  if (envBottom > 0) {
    root.style.setProperty('--fc-safe-bottom', `${Math.ceil(envBottom)}px`);
  } else if (isCapAndroid) {
    root.style.setProperty('--fc-safe-bottom', '16px');
  } else {
    root.style.setProperty('--fc-safe-bottom', '0px');
  }
}

export function initSafeAreaInsets(): () => void {
  syncSafeAreaInsets();
  const t1 = window.setTimeout(syncSafeAreaInsets, 150);
  const t2 = window.setTimeout(syncSafeAreaInsets, 600);
  window.addEventListener('resize', syncSafeAreaInsets);
  window.addEventListener('orientationchange', syncSafeAreaInsets);
  window.visualViewport?.addEventListener('resize', syncSafeAreaInsets);

  return () => {
    window.clearTimeout(t1);
    window.clearTimeout(t2);
    window.removeEventListener('resize', syncSafeAreaInsets);
    window.removeEventListener('orientationchange', syncSafeAreaInsets);
    window.visualViewport?.removeEventListener('resize', syncSafeAreaInsets);
  };
}
