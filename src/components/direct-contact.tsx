import { Fragment } from 'react';
import { Icon } from '@/components/icon';
import { contact } from '@/content/contact';
import styles from '@/sections/contact.module.css';

/** Where the address may wrap: before the "@" and before the last part of the name. */
const emailParts = contact.email.text.split(/(?=@)|(?=\.[^.@]+@)/);

/** The large phone and e-mail links of the contact card, also shown by the booking section's fallback card. */
export function DirectContact() {
  const { phone, email } = contact;
  return (
    <>
      <a className={styles.direct} href={phone.href}>
        <Icon name="tel" />
        <span>
          <small>Telefon</small>
          {phone.text}
        </span>
      </a>
      <a className={styles.direct} href={email.href}>
        <Icon name="mail" />
        <span>
          <small>E-mail</small>
          {emailParts.map((part, index) => (
            <Fragment key={part}>
              {index > 0 && <wbr />}
              {part}
            </Fragment>
          ))}
        </span>
      </a>
    </>
  );
}
