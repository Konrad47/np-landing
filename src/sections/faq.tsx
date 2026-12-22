import { faq } from '@/content/faq';
import styles from './faq.module.css';

export function Faq() {
  return (
    <section id="faq" className={`wrap section split ${styles.faq}`}>
      <div data-reveal>
        <p className="eyebrow">FAQ</p>
        <h2 className={styles.heading}>
          Przed pierwszym <em>spotkaniem</em>
        </h2>
      </div>
      <div data-reveal>
        {faq.map(({ question, answer }) => (
          <details key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
