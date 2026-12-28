/**
 * Resolves a public asset path relative to Vite's BASE_URL (`/` in dev, `./` in builds).
 * Ensures assets load correctly both in AI Studio preview and nested CDN paths like Yandex Games.
 */
export function assetUrl(relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, '');
  const metaEnv = (import.meta as unknown as { env?: { BASE_URL?: string } }).env;
  const base = metaEnv?.BASE_URL || './';
  if (base === './' || base === '.') {
    return `./${clean}`;
  }
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}
