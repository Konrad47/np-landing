import { bookingSwitch } from '@/booking/switch';
import { RichText } from '@/components/rich-text';
import { contactFormSwitch, formSettings } from '@/contact-form/switch';
import { kalendarzRezerwacji, prywatnosc } from '@/content/content';
import { pageMetadata, pages } from '@/lib/site';
import styles from './privacy.module.css';

export const metadata = pageMetadata(pages.privacy);

// A bare page: no header and no footer. The text is chosen at build time from the same switch as
// the form (FORM_ON, then the domain and keys), so the policy names the email service only when the
// form is actually on. The name comes from the sender, through the `{usługa e-mail}` token. While the
// calendar is on, the booking part follows.
export default function PrivacyPage() {
  const { on } = contactFormSwitch(process.env.FORM_ON === 'on', formSettings());
  const text = on ? prywatnosc.zFormularzem : prywatnosc.bezFormularza;
  return (
    <main className={`wrap section ${styles.privacy}`}>
      <a href="/#kontakt">← Wróć do kontaktu</a>
      <h1>{prywatnosc.tytul}</h1>
      <RichText blocks={bookingSwitch(kalendarzRezerwacji).on ? [...text, ...kalendarzRezerwacji.prywatnosc] : text} />
    </main>
  );
}
