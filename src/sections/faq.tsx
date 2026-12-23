import { InlineRichText, RichText } from '@/components/rich-text';
import { faqNaglowek } from '@/content/content';
import { faq } from '@/content/faq';
import styles from './faq.module.css';

export function Faq() {
  return (
    <section id="faq" className={`wrap section split ${styles.faq}`}>
      <div data-reveal>
        <p className="eyebrow">{faqNaglowek.nadtytul}</p>
        <h2 className={styles.heading}>
          <InlineRichText block={faqNaglowek.naglowek[0]} />
        </h2>
      </div>
      <div data-reveal>
        {faq.map(({ question, answer }) => (
          <details key={question}>
            <summary>{question}</summary>
            <RichText blocks={answer} />
          </details>
        ))}
      </div>
    </section>
  );
}
