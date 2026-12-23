// The one place that decides what the site's domain is. Read at build time. No imports, so that
// next.config.ts can load it without loading anything that reads content.

const message = 'SITE_URL must be a plain https address without path, query or login details, for example https://example.pl.';

/** Returns the origin of a plain https address, '' for an empty value, and throws otherwise. */
export function siteOrigin(value: string | undefined): string {
  if (!value) return '';
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(message);
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error(message);
  }
  return url.origin;
}

/** The address the site is built for, '' without a domain. `SITE_URL` is filled in by next.config.ts. */
export function currentOrigin(): string {
  return siteOrigin(process.env.SITE_URL);
}
