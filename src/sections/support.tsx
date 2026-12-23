import { Icon } from '@/components/icon';
import { Photo } from '@/components/photo';
import { InlineRichText, RichText } from '@/components/rich-text';
import { jakPomagam } from '@/content/content';
import { supportAreas } from '@/content/support';
import styles from './support.module.css';

export function Support() {
  return (
    <section id="wsparcie" className={`wrap split section ${styles.support}`}>
      <div className={styles.text} data-reveal>
        <p className="eyebrow">{jakPomagam.nadtytul}</p>
        <h2>
          <InlineRichText block={jakPomagam.naglowek[0]} />
        </h2>
        <p>{jakPomagam.wstep}</p>
        {supportAreas.map(({ title, text, link }) => (
          <details key={title}>
            <summary>{title}</summary>
            <RichText blocks={text} />
            {link && (
              <a className="text-link" href={link.href}>
                {link.text} <Icon name="down" />
              </a>
            )}
          </details>
        ))}
      </div>
      <Photo
        name="latarnia"
        alt={jakPomagam.opisZdjecia}
        className={styles.photo}
        sizes="(max-width: 560px) 100vw, (max-width: 960px) 560px, (max-width: 1250px) 43vw, 538px"
        data-reveal
      />
    </section>
  );
}
