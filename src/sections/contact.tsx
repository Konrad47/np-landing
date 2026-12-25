import dynamic from 'next/dynamic';
import { DirectContact } from '@/components/direct-contact';
import { Icon } from '@/components/icon';
import { InlineRichText } from '@/components/rich-text';
import { Wave } from '@/components/wave';
import { emailSender } from '@/contact-form/email-sender';
import { contactFormSwitch, formSettings } from '@/contact-form/switch';
import { contact } from '@/content/contact';
import { kontakt } from '@/content/content';
import { privacyLink } from '@/content/navigation';
import styles from './contact.module.css';

// The condition is settled at build time, so a build with the form off contains neither the form nor Turnstile.
const ContactForm =
  process.env.CONTACT_FORM === 'on' ? dynamic(() => import('@/contact-form/contact-form').then((module) => module.ContactForm)) : null;

export function Contact() {
  const form = contactFormSwitch(formSettings(), emailSender);
  const { phone, email, instagram, addresses } = contact;
  return (
    <section id="kontakt" className={`section ${styles.contact}`}>
      <Wave edge="upper" />
      <div className={`wrap split ${styles.split}`}>
        <div data-reveal>
          <p className="eyebrow">{kontakt.nadtytul}</p>
          <h2>
            <InlineRichText block={kontakt.naglowek[0]} />
          </h2>
          <p>{kontakt.wstep}</p>
          <address className={styles.address}>
            <a href={phone.href}>
              <Icon name="tel" />
              {phone.text}
            </a>
            <a href={email.href}>
              <Icon name="mail" />
              {email.text}
            </a>
            <a href={instagram.href} target="_blank" rel="noopener noreferrer" aria-label={instagram.label}>
              <Icon name="instagram" />
              {instagram.text}
            </a>
            {addresses.map(({ placeName, street, city, mapHref }) => (
              <a key={mapHref} href={mapHref} rel="noreferrer">
                <Icon name="pin" />
                {placeName ? `${placeName}, ` : ''}
                {street}, {city}
              </a>
            ))}
          </address>
        </div>
        {form.on && ContactForm ? (
          <div data-reveal>
            <ContactForm siteKey={form.siteKey} phone={phone} email={email} />
          </div>
        ) : (
          <div className={`card ${styles.card}`} data-reveal>
            <h3 className={styles.heading}>{kontakt.naglowekKarty}</h3>
            <DirectContact />
            <small className={styles.hint}>
              <InlineRichText block={kontakt.uwaga[0]} /> <a href={privacyLink.href}>Jak przetwarzam dane?</a>
            </small>
          </div>
        )}
      </div>
    </section>
  );
}
