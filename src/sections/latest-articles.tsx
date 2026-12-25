import { ArticleCard } from '@/articles/article-card';
import cardStyles from '@/articles/article-card.module.css';
import { Icon } from '@/components/icon';
import { InlineRichText } from '@/components/rich-text';
import { articles, articlesPage } from '@/content/content';
import styles from './latest-articles.module.css';

/** The three newest articles on the home page; nothing while none is published. */
export function LatestArticles() {
  if (articles.length === 0) return null;
  return (
    <section id="artykuly" className={`wrap section ${styles.teaser}`} aria-labelledby="artykuly-title">
      <div className={styles.top} data-reveal>
        <div>
          <p className="eyebrow">Artykuły</p>
          <h2 className={styles.heading} id="artykuly-title">
            <InlineRichText block={articlesPage.naglowekZajawki[0]} />
          </h2>
        </div>
        <a className="button" href="/artykuly">
          Wszystkie artykuły <Icon name="arrow" />
        </a>
      </div>
      <div className={`${cardStyles.grid} ${styles.grid}`}>
        {articles.slice(0, 3).map((article) => (
          <ArticleCard key={article.adres} article={article} />
        ))}
      </div>
    </section>
  );
}
