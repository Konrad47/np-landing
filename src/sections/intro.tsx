import styles from './intro.module.css';

export function Intro() {
  return (
    <section className={styles.intro} id="poznajmy" aria-label="Poznajmy się">
      <div className={styles.mark} aria-hidden="true">
        “
      </div>
      <blockquote className={styles.quote} data-reveal>
        „W drodze do siebie” powstało z potrzeby stworzenia <em>bezpiecznej przestrzeni</em> w świecie pełnym pośpiechu, presji i nieustannego chaosu. Możesz tu na chwilę się zatrzymać i wrócić do siebie.
      </blockquote>
      <p className={styles.signature}>Natalia Pisarek</p>
      <p className={styles.role}>Psycholożka, psychoterapeutka CBT w trakcie szkolenia</p>
    </section>
  );
}
