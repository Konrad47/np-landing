import { Photo } from '@/components/photo';
import { Wave } from '@/components/wave';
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
            alt="Natalia Pisarek, psycholożka w Lublinie"
            className={styles.photo}
            sizes="(max-width: 960px) min(88vw, 360px), 430px"
          />
        </figure>
        <div className={styles.text} data-reveal>
          <p className="eyebrow">O mnie</p>
          <h2>
            Cześć, mam na imię <em>Natalia</em>
          </h2>
          <p>
            Od 2022 roku jestem psycholożką. Obecnie szkolę się w psychoterapii poznawczo-behawioralnej (CBT). Pracuję głównie online, a w Lublinie przyjmuję też w dwóch gabinetach.
          </p>
          <p>
            Szczególnie bliska jest mi praca z osobami po rozstaniu. Czasem po zakończeniu relacji trudno przypomnieć sobie, co lubisz, czego potrzebujesz i jak chcesz spędzać czas. Możemy przyjrzeć się temu razem.
          </p>
          <p>Łączę narzędzia CBT z uważnością na ciało i emocje. Szanuję Twoje tempo i to, ile chcesz o sobie opowiedzieć.</p>
          <details>
            <summary>Wykształcenie i doświadczenie</summary>
            <ul>
              <li>
                Ukończyłam jednolite studia magisterskie z psychologii na Katolickim Uniwersytecie Lubelskim. Podczas studiów zajmowałam się psychologią kliniczną i psychologią osobowości.
              </li>
              <li>
                Jestem w trakcie czteroletniego szkolenia w Akademii Psychoterapii InterEgo. Należę do Polskiego Towarzystwa Terapii Poznawczej i Behawioralnej.
              </li>
              <li>
                Uczestniczyłam w Studium Polskiego Towarzystwa Dialogu Motywującego. Jestem też certyfikowaną doradczynią zawodową i asystentką terapii uzależnień.
              </li>
              <li>Regularnie korzystam z superwizji. Sama przeszłam dwuletnią terapię.</li>
            </ul>
          </details>
        </div>
      </div>
      <Stats />
      <Wave edge="lower" />
    </section>
  );
}
