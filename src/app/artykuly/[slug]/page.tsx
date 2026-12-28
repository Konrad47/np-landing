import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArticleMeta } from '@/articles/article-meta';
import { Icon } from '@/components/icon';
import { RichText } from '@/components/rich-text';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import bandStyles from '@/components/title-band.module.css';
import { type Article, articles, articlesPage, visibility } from '@/content/content';
import { bookingHref } from '@/content/navigation';
import { currentOrigin, pageMetadata } from '@/lib/site';
import { articleStructuredData, structuredDataJson } from '@/lib/structured-data';
import styles from './article-page.module.css';

// One page per published article, all prerendered. An address that is not an article's answers with
// the prerendered 404 page, never with a render at request time; with Artykuły switched off or no article,
// none is prerendered.
export const dynamicParams = false;

type Props = { readonly params: Promise<{ slug: string }> };

export function generateStaticParams(): { slug: string }[] {
  return visibility.artykuly ? articles.map((article) => ({ slug: article.adres })) : [];
}

async function articleOf({ params }: Props): Promise<Article> {
  const { slug } = await params;
  const article = articles.find((a) => a.adres === slug);
  if (!visibility.artykuly || !article) notFound();
  return article;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const article = await articleOf(props);
  const { sharing } = article.okladka;
  return pageMetadata({
    path: `/artykuly/${article.adres}`,
    title: article.tytul,
    description: article.wstep,
    type: 'article',
    publishedTime: article.data,
    image: { path: sharing.file, width: sharing.width, height: sharing.height, alt: article.opisOkladki },
  });
}

export default async function ArticlePage(props: Props) {
  const article = await articleOf(props);
  const cover = article.okladka;
  return (
    <>
      <SiteHeader variant="short" />
      <main>
        <div className={`${bandStyles.band} ${styles.band}`}>
          <a className={bandStyles.back} href="/artykuly">
            <Icon name="back" /> Artykuły
          </a>
          <h1>{article.tytul}</h1>
          <ArticleMeta className={styles.meta} date={article.data} topics={article.tematy} />
        </div>
        <figure className={styles.cover}>
          {/* The cover's files are already resized by the build step, so next/image has nothing to do. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cover.files.at(-1)?.file}
            srcSet={cover.files.map(({ file, width }) => `${file} ${width}w`).join(', ')}
            sizes="(max-width: 620px) 90vw, min(1120px, 85vw)"
            width={cover.width}
            height={cover.height}
            alt={article.opisOkladki}
            loading="eager"
            fetchPriority="high"
          />
        </figure>
        <article className={styles.article}>
          <p className={styles.lead}>{article.wstep}</p>
          <div className={styles.body}>
            <RichText blocks={article.tresc} />
          </div>
          <a className={styles.back} href="/artykuly">
            <Icon name="back" /> Wszystkie artykuły
          </a>
        </article>
        <div className={styles.end}>
          <p>{articlesPage.zakonczenie}</p>
          <a className={`button ${styles.call}`} href={bookingHref(visibility.terminy, false)}>
            Umów wizytę <Icon name="arrow" />
          </a>
        </div>
      </main>
      <SiteFooter variant="short" />
      {currentOrigin() ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredDataJson(articleStructuredData(article)) }} />
      ) : null}
    </>
  );
}
