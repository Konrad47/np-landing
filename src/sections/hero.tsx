import { Icon } from '@/components/icon';
import { photoProps } from '@/components/photo';
import { InlineRichText } from '@/components/rich-text';
import { Wave } from '@/components/wave';
import { powitanie, visibility } from '@/content/content';
import { bookingHref } from '@/content/navigation';
import type { Visibility } from '@/content/visibility';
import styles from './hero.module.css';

// A phone loads only the tall photo, a wider window only the wide one. Both are drawn cropped:
// the wide one up to 114% of the window, the tall one by the hero's height (about 0.563 of it).
const tall = photoProps({ name: 'gory-pion', alt: '', sizes: 'max(100vw, 50svh)' });
const wide = photoProps({ name: 'gory', alt: '', sizes: '114vw', loading: 'eager', fetchPriority: 'high' });

/** The sections after Powitanie that can be hidden, in page order, by the part that shows them. */
const nextSections: [keyof Visibility, string][] = [
  ['cytat', 'poznajmy'],
  ['oMnie', 'o-mnie'],
  ['jakPomagam', 'wsparcie'],
  ['diagnozaAdhd', 'adhd'],
  ['opinie', 'opinie'],
  ['zajawkaArtykulow', 'artykuly'],
  ['faq', 'faq'],
  ['terminy', 'terminy'],
];

/** Where the scroll cue leads: the first shown section after Powitanie, or Kontakt, which is always shown. */
export function scrollCueOf(shown: Visibility): { href: string; label: string } {
  const id = nextSections.find(([part]) => shown[part])?.[1] ?? 'kontakt';
  return { href: `#${id}`, label: id === 'poznajmy' ? 'Przewiń do wprowadzenia' : 'Przewiń do następnej sekcji' };
}

export function Hero() {
  const cue = scrollCueOf(visibility);
  return (
    <section className={styles.hero} aria-labelledby="tytul">
      <picture className={styles.picture}>
        <source media="(max-width: 900px)" srcSet={tall.srcSet} sizes={tall.sizes} />
        <img className={styles.landscape} {...wide} alt="" />
      </picture>
      <div className={styles.copy}>
        <p className={`eyebrow ${styles.eyebrow}`}>{powitanie.nadtytul}</p>
        <h1 id="tytul">
          <InlineRichText block={powitanie.naglowek[0]} />
        </h1>
        <p className={styles.subtitle}>{powitanie.podtytul}</p>
        <a className={`button ${styles.primary}`} href={bookingHref(visibility.terminy, true)}>
          <Icon name="calendar" /> Umów wizytę
        </a>
      </div>
      <a className={styles.scroll} href={cue.href} aria-label={cue.label}>
        <Icon name="down" />
      </a>
      <Wave />
    </section>
  );
}
