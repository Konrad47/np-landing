import { Photo } from '@/components/photo';
import { InlineRichText, RichText } from '@/components/rich-text';
import { Wave } from '@/components/wave';
import { liczby, oMnie, statItems } from '@/content/content';
import { Stats } from './stats';
import styles from './about.module.css';

export function About() {
  return (
    <section id="o-mnie" className={`section ${styles.about}`}>
      <Wave edge="upper" mirrored />
      <div className={`wrap split ${styles.split}`}>
        <figure className={styles.portrait} data-reveal>
          <Photo
            name="natalia-pisarek"
            alt={oMnie.opisZdjecia}
            className={styles.photo}
            sizes="(max-width: 960px) min(88vw, 360px), 430px"
          />
        </figure>
        <div className={styles.text} data-reveal>
          <p className="eyebrow">{oMnie.nadtytul}</p>
          <h2>
            <InlineRichText block={oMnie.naglowek[0]} />
          </h2>
          <RichText blocks={oMnie.opis} />
          <details>
            <summary>{oMnie.tytulListy}</summary>
            <ul>
              {oMnie.wyksztalcenie.map((entry) => (
                <li key={entry}>{entry}</li>
              ))}
            </ul>
          </details>
        </div>
      </div>
      <Stats items={statItems(liczby)} />
      <Wave edge="lower" />
    </section>
  );
}
