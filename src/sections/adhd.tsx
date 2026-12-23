import { Icon } from '@/components/icon';
import { InlineRichText, RichText } from '@/components/rich-text';
import { Wave } from '@/components/wave';
import { diagnozaAdhd } from '@/content/content';
import { packageNoun } from '@/content/shared';
import styles from './adhd.module.css';

export function Adhd() {
  const { nadtytul, naglowek, cena, liczbaSpotkan, opis } = diagnozaAdhd;
  return (
    <section id="adhd" className={`section ${styles.adhd}`}>
      <Wave edge="upper" />
      <div className="wrap split">
        <div data-reveal>
          <p className="eyebrow">{nadtytul}</p>
          <h2 className={styles.heading}>
            <InlineRichText block={naglowek[0]} />
          </h2>
          <p className={styles.price}>
            {`Pakiet ${liczbaSpotkan} ${packageNoun(liczbaSpotkan)} z diagnozą `}
            <strong>{`${cena} zł`}</strong>
          </p>
        </div>
        <div data-reveal>
          <RichText blocks={opis} />
          <a href="#kontakt" className="text-link">
            Zapytaj o diagnozę <Icon name="arrow" />
          </a>
        </div>
      </div>
      <Wave edge="lower" mirrored />
    </section>
  );
}
