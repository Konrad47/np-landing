import type { MetadataRoute } from 'next';
import { currentOrigin } from '@/lib/site';

// Crawling is allowed on every page; the pages themselves say noindex until a domain exists.
export default function robots(): MetadataRoute.Robots {
  const origin = currentOrigin();
  return {
    rules: { userAgent: '*', allow: '/' },
    ...(origin ? { sitemap: `${origin}/sitemap.xml` } : {}),
  };
}
