import { Icon } from '@/components/icon';
import { Wave } from '@/components/wave';
import styles from './adhd.module.css';

export function Adhd() {
  return (
    <section id="adhd" className={`section ${styles.adhd}`}>
      <Wave edge="upper" />
      <div className="wrap split">
        <div data-reveal>
          <p className="eyebrow">Diagnostyka psychologiczna</p>
          <h2 className={styles.heading}>
            Diagnoza ADHD <em>u dorosłych</em>
          </h2>
          <p className={styles.price}>
            Pakiet 5 spotkań z diagnozą <strong>1000 zł</strong>
          </p>
        </div>
        <div data-reveal>
          <p>
            Trudno Ci skupić się na rozmowie, pamiętać o terminach albo dokończyć rozpoczęte zadania? Takie trudności mogą mieć różne przyczyny. Diagnoza pomaga sprawdzić, czy wiążą się z ADHD.
          </p>
          <p>
            W diagnozie osób dorosłych korzystam z wywiadu <strong>DIVA-5</strong>. Rozmawiamy o tym, jak wygląda Twoje życie teraz i czy podobne trudności pojawiały się już w dzieciństwie.
          </p>
          <p>
            Stosuję też testy, które pomagają odróżnić ADHD od innych zaburzeń. Uzupełniam badanie o Inwentarz Osobowości <strong>NEO-PI-R</strong>, żeby lepiej poznać Twoje cechy osobowości.
          </p>
          <a href="#kontakt" className="text-link">
            Zapytaj o diagnozę <Icon name="arrow" />
          </a>
        </div>
      </div>
      <Wave edge="lower" mirrored />
    </section>
  );
}
