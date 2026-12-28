import { notFound } from 'next/navigation';
import { Icon } from '@/components/icon';
import { Reveals } from '@/components/reveals';
import { InlineRichText, RichText } from '@/components/rich-text';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import bandStyles from '@/components/title-band.module.css';
import { Wave } from '@/components/wave';
import { dlaPacjenta, visibility } from '@/content/content';
import { bookingHref } from '@/content/navigation';
import { scales, topics } from '@/content/scales';
import { scoringCardsHref } from '@/content/shared';
import { pageMetadata, pages } from '@/lib/site';
import { ScaleCatalogue } from '@/patient/scale-catalogue';
import styles from './patient-page.module.css';

export const metadata = pageMetadata(pages.patient);

export default function PatientPage() {
  // Switched off, the page is prerendered as not found.
  if (!visibility.dlaPacjenta) notFound();
  return (
    <>
      <SiteHeader variant="short" />
      <main>
        <div className={bandStyles.band}>
          <a className={bandStyles.back} href="/">
            <Icon name="back" /> Strona główna
          </a>
          <h1>
            <InlineRichText block={dlaPacjenta.naglowek[0]} />
          </h1>
          <p>{dlaPacjenta.wstep}</p>
          <Wave />
        </div>
        <section className={`wrap ${styles.screenings}`} id="testy" aria-labelledby="testy-title">
          <div className={styles.lead}>
            {/* A small fixed SVG: no resizing, so next/image has nothing to do. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={styles.logo} src="/img/logo.svg" alt="" width="52" height="52" />
            <h2 id="testy-title">
              <InlineRichText block={dlaPacjenta.naglowekSekcji[0]} />
            </h2>
            <RichText blocks={dlaPacjenta.opis} />
            <a className={`button ${styles.allScores}`} download href={scoringCardsHref}>
              Pobierz same karty punktacji (PDF) <Icon name="download" />
            </a>
          </div>
          <ScaleCatalogue scales={scales} topics={topics} />
        </section>
        <div className={styles.end}>
          <p>{dlaPacjenta.zakonczenie}</p>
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
