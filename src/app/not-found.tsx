import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import bandStyles from '@/components/title-band.module.css';
import { Wave } from '@/components/wave';
import { contactLink } from '@/content/navigation';
import { pageMetadata, pages } from '@/lib/site';
import styles from './not-found.module.css';

export const metadata = pageMetadata(pages.notFound);

export default function NotFound() {
  return (
    <>
      <SiteHeader variant="short" />
      <main className={styles.page}>
        <div className={`${bandStyles.band} ${bandStyles.tall}`}>
          <p className={`eyebrow ${styles.label}`}>Błąd 404</p>
          <h1>Nie ma <em>takiej strony</em></h1>
          <p>Adres mógł się zmienić albo wkradła się do niego literówka.</p>
          <div className={styles.links}>
            <a className={`button ${styles.primary}`} href="/">Strona główna</a>
            <a className={styles.contact} href={contactLink.href}>{contactLink.text}</a>
          </div>
          <Wave />
        </div>
      </main>
      <SiteFooter variant="short" />
    </>
  );
}
