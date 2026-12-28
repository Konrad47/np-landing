import { notFound } from 'next/navigation';
import { RichText } from '@/components/rich-text';
import { regulamin, visibility } from '@/content/content';
import { contact } from '@/content/contact';
import { bookingHref } from '@/content/navigation';
import { pageMetadata, pages } from '@/lib/site';
import privacyStyles from '../prywatnosc/privacy.module.css';
import styles from './terms.module.css';

export const metadata = pageMetadata(pages.terms);

// A bare page like the privacy policy: no header and no footer.
export default function TermsPage() {
  // Switched off, the page is prerendered as not found.
  if (!regulamin.wlaczony) notFound();
  const { firm, email, phone } = contact;
  return (
    <main className={`wrap section ${privacyStyles.privacy}`}>
      <a href={bookingHref(visibility.terminy, false)}>{visibility.terminy ? '← Wróć do terminów' : '← Wróć do kontaktu'}</a>
      <h1>{regulamin.tytul}</h1>
      {firm && (
        <p className={styles.firm}>
          <strong>{firm.name}</strong>
          {firm.address}
          <br />
          {`NIP ${firm.nip}${firm.regon ? ` · REGON ${firm.regon}` : ''}`}
          <br />
          <a href={email.href}>{email.text}</a> · <a href={phone.href}>{phone.text}</a>
        </p>
      )}
      <RichText blocks={regulamin.tresc} />
    </main>
  );
}
