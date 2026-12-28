import type { MetadataRoute } from 'next';
import { notFound } from 'next/navigation';
import { articles, visibility } from '@/content/content';
import { currentOrigin, pages } from '@/lib/site';

// Only the indexed pages. Without a domain there is no sitemap: the address answers 404.
// The patient page comes in only while it is shown, the articles list and each article only while
// Artykuły is shown with a published article.
export default function sitemap(): MetadataRoute.Sitemap {
  const origin = currentOrigin();
  if (!origin) notFound();
  const paths = [pages.home.path];
  if (visibility.dlaPacjenta) paths.push(pages.patient.path);
  if (visibility.artykuly) paths.push('/artykuly', ...articles.map((article) => `/artykuly/${article.adres}`));
  return paths.map((path) => ({ url: origin + path }));
}
