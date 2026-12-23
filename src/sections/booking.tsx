import { Icon } from '@/components/icon';
import { InlineRichText, RichText } from '@/components/rich-text';
import { Wave } from '@/components/wave';
import { terminy } from '@/content/content';
import styles from './booking.module.css';

export function Booking() {
  return (
    <section id="terminy" className={`section ${styles.booking}`}>
      <Wave edge="upper" mirrored />
      <div className="wrap split">
        <div data-reveal>
          <p className="eyebrow">{terminy.nadtytul}</p>
          <h2>
            <InlineRichText block={terminy.naglowek[0]} />
          </h2>
          <RichText blocks={terminy.opis} />
        </div>
        <div className={`card ${styles.card}`} data-reveal>
          <Icon name="calendar" className={styles.icon} />
          <RichText blocks={terminy.wskazowka} className={styles.sentence} />
        </div>
      </div>
    </section>
  );
}
