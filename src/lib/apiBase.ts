/**
 * Resolves backend API URLs for both web deployments (relative `/api/...`)
 * and packaged Capacitor Android/iOS builds (where `VITE_API_BASE_URL`
 * points to the hosted FemCura server).
 */
export function apiUrl(path: string): string {
  const rawBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || '';
  const base = rawBase.replace(/\/+$/, '');
  return `${base}${path}`;
}
