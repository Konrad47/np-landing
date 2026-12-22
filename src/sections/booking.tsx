import { Icon } from '@/components/icon';
import { Wave } from '@/components/wave';
import styles from './booking.module.css';

export function Booking() {
  return (
    <section id="terminy" className={`section ${styles.booking}`}>
      <Wave edge="upper" mirrored />
      <div className="wrap split">
        <div data-reveal>
          <p className="eyebrow">Terminy</p>
          <h2>
            Umów <em>spotkanie</em>
          </h2>
          <p>
            Sesja online trwa <strong>50 minut</strong>. Zadzwoń lub napisz do mnie, a wspólnie wybierzemy dogodny termin. Potwierdzę go osobiście i podam, jak się połączyć.
          </p>
          <p>Jeśli wolisz spotkać się w Lublinie, powiedz mi o tym od razu.</p>
        </div>
        <div className={`card ${styles.card}`} data-reveal>
          <Icon name="calendar" className={styles.icon} />
          <p className={styles.sentence}>
            O najbliższe wolne terminy zapytaj <a href="#kontakt">telefonicznie lub e-mailem</a>.
          </p>
        </div>
      </div>
    </section>
  );
}
