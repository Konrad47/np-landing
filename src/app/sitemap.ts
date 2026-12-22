import type { MetadataRoute } from 'next';
import { notFound } from 'next/navigation';
import { currentOrigin, pages } from '@/lib/site';

// Only the indexed pages. Without a domain there is no sitemap: the address answers 404.
export default function sitemap(): MetadataRoute.Sitemap {
  const origin = currentOrigin();
  if (!origin) notFound();
  return [pages.home, pages.patient].map((page) => ({ url: origin + page.path }));
}
