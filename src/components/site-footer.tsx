import { visibility } from '@/content/content';
import { contact } from '@/content/contact';
import { articlesLink, contactLink, patientLink, privacyLink, termsLink } from '@/content/navigation';
import { Icon } from './icon';
import styles from './site-footer.module.css';

/**
 * Full: the home page, with the link to the patient page and "Wróć na górę". Short: the other pages, ending on "Kontakt".
 * The links to the patient page, the articles and the terms appear only while those are shown.
 */
export function SiteFooter({ variant = 'full' }: { variant?: 'full' | 'short' }) {
  const full = variant === 'full';
  const articles = visibility.artykuly && <a href={articlesLink.href}>{articlesLink.text}</a>;
  const { firm } = contact;
  return (
    <footer className={styles.footer}>
      <div className={`wrap ${styles.wrap}`}>
        <a className={styles.brand} href={full ? '#start' : '/'}>
          {/* A small fixed SVG: no resizing, so next/image has nothing to do. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/symbol.svg" alt="" width="44" height="44" />
          <span>Natalia Pisarek</span>
        </a>
        {full && visibility.dlaPacjenta && <a href={patientLink.href}>{patientLink.text}</a>}
        {full && articles}
        <a className={styles.instagram} href={contact.instagram.href} target="_blank" rel="noopener noreferrer" aria-label={contact.instagram.label}>
          <Icon name="instagram" />
          {contact.instagram.text}
        </a>
        {!full && articles}
        <a href={privacyLink.href}>{privacyLink.text}</a>
        {visibility.regulamin && <a href={termsLink.href}>{termsLink.text}</a>}
        {full ? (
          <a className={styles.back} href="#start">
            Wróć na górę <Icon name="down" />
          </a>
        ) : (
          <a href={contactLink.href}>{contactLink.text}</a>
        )}
        {firm && (
          <p className={styles.legal}>
            {`${firm.name} · ${firm.address} · NIP ${firm.nip}${firm.regon ? ` · REGON ${firm.regon}` : ''}`}
          </p>
        )}
      </div>
    </footer>
  );
}
