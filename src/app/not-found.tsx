import { InlineRichText } from '@/components/rich-text';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import bandStyles from '@/components/title-band.module.css';
import { Wave } from '@/components/wave';
import { articles, strona404 } from '@/content/content';
import { contactLink } from '@/content/navigation';
import { pageMetadata, pages } from '@/lib/site';
import styles from './not-found.module.css';

export const metadata = pageMetadata(pages.notFound);

export default function NotFound() {
  const hasArticles = articles.length > 0;
  return (
    <>
      <SiteHeader variant="short" hasArticles={hasArticles} />
      <main className={styles.page}>
        <div className={`${bandStyles.band} ${bandStyles.tall}`}>
          <p className={`eyebrow ${styles.label}`}>{strona404.nadtytul}</p>
          <h1>
            <InlineRichText block={strona404.naglowek[0]} />
          </h1>
          <p>{strona404.opis}</p>
          <div className={styles.links}>
            <a className={`button ${styles.primary}`} href="/">Strona główna</a>
            <a className={styles.contact} href={contactLink.href}>{contactLink.text}</a>
          </div>
          <Wave />
        </div>
      </main>
      <SiteFooter variant="short" hasArticles={hasArticles} />
    </>
  );
}
