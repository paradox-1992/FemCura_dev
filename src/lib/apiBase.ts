const DEFAULT_NATIVE_API_BASE_URL = 'https://femcura.ai.studio';

function isCapacitorNative(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  if (typeof cap?.isNativePlatform === 'function' && cap.isNativePlatform()) {
    return true;
  }
  const { protocol, hostname, port } = window.location;
  if (protocol === 'capacitor:') return true;
  if (protocol === 'https:' && hostname === 'localhost' && !port) return true;
  return false;
}

/**
 * Resolves backend API URLs for both web deployments (relative `/api/...`)
 * and packaged Capacitor Android/iOS builds (which default to the published
 * FemCura backend unless overridden via `VITE_API_BASE_URL`).
 */
export function apiUrl(path: string): string {
  const configured = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || '';
  const rawBase = configured || (isCapacitorNative() ? DEFAULT_NATIVE_API_BASE_URL : '');
  const base = rawBase.replace(/\/+$/, '');
  return `${base}${path}`;
}
