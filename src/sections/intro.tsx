import { InlineRichText } from '@/components/rich-text';
import { cytat } from '@/content/content';
import styles from './intro.module.css';

export function Intro() {
  return (
    <section className={styles.intro} id="poznajmy" aria-label="Poznajmy się">
      <div className={styles.mark} aria-hidden="true">
        “
      </div>
      <blockquote className={styles.quote} data-reveal>
        <InlineRichText block={cytat.tresc[0]} />
      </blockquote>
      <p className={styles.signature}>{cytat.podpis}</p>
      <p className={styles.role}>{cytat.rola}</p>
    </section>
  );
}
