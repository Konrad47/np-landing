import type { Metadata } from 'next';

// The one place that decides what the site's domain is. Read at build time.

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

// ---- Search data -------------------------------------------------------------------------

/** The address the site is built for, '' without a domain. `SITE_URL` is filled in by next.config.ts. */
export function currentOrigin(): string {
  return siteOrigin(process.env.SITE_URL);
}

/** The sharing picture, `public/udostepnianie.jpg`. */
export const sharingImage = {
  path: '/udostepnianie.jpg',
  width: 1200,
  height: 630,
  alt: 'Dwie osoby pomagają sobie na skalistym zboczu, w tle góry o zachodzie słońca',
};

export type PageInfo = {
  /** The page's own address, for example `/dla-pacjenta`. */
  path: string;
  title: string;
  description?: string;
  /** Title and description for sharing, when they differ from the page's own. */
  share?: { title: string; description: string };
  /** False for a page that is never indexed, even with a domain. */
  indexable?: boolean;
};

/** The pages with their old titles and descriptions; the 404 title is new. */
export const pages = {
  home: {
    path: '/',
    title: 'Psycholog Lublin i online | Psychoterapia CBT – Natalia Pisarek',
    description: 'Natalia Pisarek, psycholożka w Lublinie. Psychoterapia CBT głównie online, konsultacje w gabinecie i diagnoza ADHD u dorosłych. Poznaj mnie i zapytaj o termin.',
    share: { title: 'W drodze do siebie | Natalia Pisarek', description: 'Psychoterapia CBT, wsparcie psychologiczne i diagnoza ADHD u dorosłych. Spotkania online i w Lublinie.' },
  },
  patient: {
    path: '/dla-pacjenta',
    title: 'Kwestionariusze przesiewowe i skale | Natalia Pisarek',
    description: 'Materiały dla dorosłych do pobrania w PDF. Sprawdź sposób liczenia, progi i autorów ASRS, AQ, DUDIT, ITQ, MDQ, OCI, PGSI, PHQ-9, BSL-23 i LSAS.',
  },
  privacy: { path: '/prywatnosc', title: 'Polityka prywatności | Natalia Pisarek', indexable: false },
  notFound: { path: '/404', title: 'Nie ma takiej strony | Natalia Pisarek', indexable: false },
} satisfies Record<string, PageInfo>;

/**
 * The metadata of one page. Without a domain every page is noindex, nofollow and carries no
 * canonical link, sharing address or picture. With a domain an indexable page gets all of them,
 * and a page with `indexable: false` stays noindex without a canonical link.
 */
export function pageMetadata(page: PageInfo): Metadata {
  const origin = currentOrigin();
  const indexed = Boolean(origin) && page.indexable !== false;
  const metadata: Metadata = {
    title: page.title,
    ...(page.description ? { description: page.description } : {}),
    robots: indexed ? { index: true, follow: true } : { index: false, follow: false },
  };
  if (page.indexable === false) return metadata;

  const title = page.share?.title ?? page.title;
  const description = page.share?.description ?? page.description;
  metadata.openGraph = {
    type: 'website',
    locale: 'pl_PL',
    title,
    ...(description ? { description } : {}),
  };
  if (!origin) return metadata;

  const url = origin + page.path;
  const image = origin + sharingImage.path;
  metadata.alternates = { canonical: url };
  metadata.openGraph = {
    ...metadata.openGraph,
    url,
    images: [{ url: image, width: sharingImage.width, height: sharingImage.height, alt: sharingImage.alt }],
  };
  metadata.twitter = {
    card: 'summary_large_image',
    title,
    ...(description ? { description } : {}),
    images: [{ url: image, alt: sharingImage.alt }],
  };
  return metadata;
}
