import { Icon } from '@/components/icon';
import { Photo } from '@/components/photo';
import { supportAreas } from '@/content/support';
import styles from './support.module.css';

export function Support() {
  return (
    <section id="wsparcie" className={`wrap split section ${styles.support}`}>
      <div className={styles.text} data-reveal>
        <p className="eyebrow">Psychoterapia CBT</p>
        <h2>
          W czym mogę Cię <em>wesprzeć?</em>
        </h2>
        <p>
          Możesz przyjść z konkretnym pytaniem albo po prostu z poczuciem, że ostatnio jest Ci trudno. Na pierwszej konsultacji wspólnie ustalimy, od czego zacząć.
        </p>
        {supportAreas.map(({ title, text, link }) => (
          <details key={title}>
            <summary>{title}</summary>
            <p>{text}</p>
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
        alt="Latarnia morska wśród fal o świcie"
        className={styles.photo}
        sizes="(max-width: 560px) 100vw, (max-width: 960px) 560px, (max-width: 1250px) 43vw, 538px"
        data-reveal
      />
    </section>
  );
}
