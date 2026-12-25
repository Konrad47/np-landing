import type { MetadataRoute } from 'next';
import { notFound } from 'next/navigation';
import { articles } from '@/content/content';
import { currentOrigin, pages } from '@/lib/site';

// Only the indexed pages. Without a domain there is no sitemap: the address answers 404.
// The articles list and each article come in only when an article is published.
export default function sitemap(): MetadataRoute.Sitemap {
  const origin = currentOrigin();
  if (!origin) notFound();
  const paths = [pages.home.path, pages.patient.path];
  if (articles.length > 0) paths.push('/artykuly', ...articles.map((article) => `/artykuly/${article.adres}`));
  return paths.map((path) => ({ url: origin + path }));
}
