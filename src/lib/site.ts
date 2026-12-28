import type { Metadata } from 'next';
import { regulamin, ustawieniaSeo } from '@/content/content';
import { currentOrigin } from './origin';

// The domain is decided in origin.ts; its functions are re-exported here for the pages and tests.
export { currentOrigin, siteOrigin } from './origin';

// ---- Search data -------------------------------------------------------------------------

/** The sharing picture, `public/udostepnianie.jpg`. */
export const sharingImage = {
  path: '/udostepnianie.jpg',
  width: 1200,
  height: 630,
  alt: ustawieniaSeo.opisObrazka,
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
  /** `article` for an article page; every other page is a website. */
  type?: 'article';
  /** An article's date, `2026-12-03`. */
  publishedTime?: string;
  /** The page's own sharing picture, in place of `sharingImage`. */
  image?: { path: string; width: number; height: number; alt: string };
};

/** The pages with their titles and descriptions from Ustawienia SEO. */
export const pages = {
  home: {
    path: '/',
    title: ustawieniaSeo.stronaGlowna.tytul,
    description: ustawieniaSeo.stronaGlowna.opis,
    share: { title: ustawieniaSeo.stronaGlowna.tytulUdostepniania, description: ustawieniaSeo.stronaGlowna.opisUdostepniania },
  },
  patient: {
    path: '/dla-pacjenta',
    title: ustawieniaSeo.dlaPacjenta.tytul,
    description: ustawieniaSeo.dlaPacjenta.opis,
  },
  privacy: { path: '/prywatnosc', title: ustawieniaSeo.prywatnosc.tytul, indexable: false },
  terms: { path: '/regulamin', title: regulamin.seoTytul, indexable: false },
  notFound: { path: '/404', title: ustawieniaSeo.strona404.tytul, indexable: false },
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
  const shared = { locale: 'pl_PL', title, ...(description ? { description } : {}) };
  metadata.openGraph =
    page.type === 'article'
      ? { type: 'article', ...shared, ...(page.publishedTime ? { publishedTime: page.publishedTime } : {}) }
      : { type: 'website', ...shared };
  if (!origin) return metadata;

  const url = origin + page.path;
  const picture = page.image ?? sharingImage;
  const image = origin + picture.path;
  metadata.alternates = { canonical: url };
  metadata.openGraph = {
    ...metadata.openGraph,
    url,
    images: [{ url: image, width: picture.width, height: picture.height, alt: picture.alt }],
  };
  metadata.twitter = {
    card: 'summary_large_image',
    title,
    ...(description ? { description } : {}),
    images: [{ url: image, alt: picture.alt }],
  };
  return metadata;
}
