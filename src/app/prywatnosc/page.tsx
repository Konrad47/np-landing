import { RichText } from '@/components/rich-text';
import { emailSender } from '@/contact-form/email-sender';
import { contactFormSwitch, formSettings } from '@/contact-form/switch';
import { prywatnosc } from '@/content/content';
import { pageMetadata, pages } from '@/lib/site';
import styles from './privacy.module.css';

export const metadata = pageMetadata(pages.privacy);

// A bare page: no header and no footer. The text is chosen at build time from the same switch as
// the form, so the policy names the email service only when the form is on. The name comes from
// the sender, through the `{usługa e-mail}` token.
export default function PrivacyPage() {
  const { on } = contactFormSwitch(formSettings(), emailSender);
  return (
    <main className={`wrap section ${styles.privacy}`}>
      <a href="/#kontakt">← Wróć do kontaktu</a>
      <h1>{prywatnosc.tytul}</h1>
      <RichText blocks={on ? prywatnosc.zFormularzem : prywatnosc.bezFormularza} />
    </main>
  );
}
