import { Icon } from '@/components/icon';
import { Reveals } from '@/components/reveals';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import bandStyles from '@/components/title-band.module.css';
import { Wave } from '@/components/wave';
import { bundles } from '@/content/scales';
import { pageMetadata, pages } from '@/lib/site';
import { ScaleCatalogue } from '@/patient/scale-catalogue';
import styles from './patient-page.module.css';

export const metadata = pageMetadata(pages.patient);

export default function PatientPage() {
  const [allScales, scoresOnly] = bundles;
  return (
    <>
      <SiteHeader variant="short" />
      <main>
        <div className={bandStyles.band}>
          <a className={bandStyles.back} href="/">
            <Icon name="back" /> Strona główna
          </a>
          <h1>Dla <em>pacjenta</em></h1>
          <p>Wybierz kwestionariusz, odpowiedz na pytania i sprawdź, jak obliczyć wynik.</p>
          <Wave />
        </div>
        <section className={`wrap ${styles.screenings}`} id="testy" aria-labelledby="testy-title">
          <div className={styles.lead}>
            {/* A small fixed SVG: no resizing, so next/image has nothing to do. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={styles.logo} src="/img/logo.svg" alt="" width="52" height="52" />
            <h2 id="testy-title">Kwestionariusze <em>i skale</em></h2>
            <p>Kwestionariusze pomagają w badaniu przesiewowym lub ocenie nasilenia objawów. <strong>Wynik nie jest diagnozą i nie zastępuje rozmowy ze specjalistą zdrowia psychicznego.</strong></p>
            <p><strong>OCI, PGSI, MDQ, LSAS i PHQ-9</strong> możesz wypełnić w czytniku PDF lub wydrukować. Wynik obliczysz samodzielnie według instrukcji. ITQ i DUDIT też zawierają pytania. Przy pozostałych skalach otwórz pytania u źródła. Strona nie zbiera Twoich odpowiedzi.</p>
            <a className={`button ${styles.allScores}`} download href={allScales.href}>
              {allScales.text} <Icon name="download" />
            </a>
            <a className={styles.scoresOnly} download href={scoresOnly.href}>{scoresOnly.text}</a>
          </div>
          <ScaleCatalogue />
        </section>
        <div className={styles.end}>
          <p>Chcesz omówić swój wynik lub dowiedzieć się, jak przebiega diagnoza? Zapraszam na konsultację.</p>
          <a className={`button ${styles.call}`} href="/#terminy">
            Umów wizytę <Icon name="arrow" />
          </a>
        </div>
      </main>
      <SiteFooter variant="short" />
      <Reveals />
    </>
  );
}
