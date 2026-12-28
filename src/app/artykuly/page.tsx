import { notFound } from 'next/navigation';
import { ArticleCard } from '@/articles/article-card';
import { ArticleCatalogue } from '@/articles/article-catalogue';
import { Icon } from '@/components/icon';
import { Reveals } from '@/components/reveals';
import { InlineRichText } from '@/components/rich-text';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import bandStyles from '@/components/title-band.module.css';
import { Wave } from '@/components/wave';
import { articles, articlesPage, usedTopics, visibility } from '@/content/content';
import { bookingHref } from '@/content/navigation';
import { pageMetadata } from '@/lib/site';
import styles from './articles-page.module.css';

export const metadata = pageMetadata({ path: '/artykuly', title: articlesPage.seoTytul, description: articlesPage.seoOpis });

export default function ArticlesPage() {
  // Switched off, or with no published article, there is no section: the page is prerendered as not found.
  if (!visibility.artykuly) notFound();
  return (
    <>
      <SiteHeader variant="short" />
      <main>
        <div className={bandStyles.band}>
          <a className={bandStyles.back} href="/">
            <Icon name="back" /> Strona główna
          </a>
          <h1>
            <InlineRichText block={articlesPage.naglowek[0]} />
          </h1>
          <p>{articlesPage.wstep}</p>
          <Wave />
        </div>
        <section className={`wrap ${styles.list}`} aria-label="Lista artykułów">
          <ArticleCatalogue
            topics={usedTopics}
            items={articles.map((article) => ({ id: article.adres, topics: article.tematy, card: <ArticleCard article={article} headingLevel={2} /> }))}
          />
        </section>
        <div className={styles.end}>
          <p>{articlesPage.zakonczenie}</p>
          <a className={`button ${styles.call}`} href={bookingHref(visibility.terminy, false)}>
            Umów wizytę <Icon name="arrow" />
          </a>
        </div>
      </main>
      <SiteFooter variant="short" />
      <Reveals />
    </>
  );
}
