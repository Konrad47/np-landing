// One article on /artykuly and in the home page's teaser. Server code: the list page renders the
// cards here and hands them to the client filter.

import { Icon } from '@/components/icon';
import type { Article } from '@/content/content';
import { ArticleMeta } from './article-meta';
import styles from './article-card.module.css';

/** `headingLevel` follows the page: 2 on the list, right under its h1; 3 in the teaser, under the section's h2. */
export function ArticleCard({ article, headingLevel = 3 }: { article: Article; headingLevel?: 2 | 3 }) {
  const { adres, tytul, data, tematy, okladka, opisOkladki, wstep } = article;
  const href = `/artykuly/${adres}`;
  const Heading = `h${headingLevel}` as const;
  return (
    <article className={styles.card} data-reveal>
      {/* The build step has already cut the sizes, so next/image has nothing to do. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={styles.cover}
        src={okladka.files.at(-1)?.file}
        srcSet={okladka.files.map(({ file, width }) => `${file} ${width}w`).join(', ')}
        sizes="(max-width: 620px) 88vw, (max-width: 960px) 316px, 355px"
        width={okladka.width}
        height={okladka.height}
        alt={opisOkladki}
        loading="lazy"
      />
      <ArticleMeta className={styles.meta} date={data} topics={tematy} />
      <Heading className={styles.heading}>
        <a className={styles.title} href={href}>
          {tytul}
        </a>
      </Heading>
      <p>{wstep}</p>
      <a className={styles.more} href={href} aria-label={`Czytaj: ${tytul}`}>
        Czytaj <Icon name="arrow" />
      </a>
    </article>
  );
}
