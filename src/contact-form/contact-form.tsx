'use client';

import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile';
import { startTransition, useActionState, useLayoutEffect, useRef, useSyncExternalStore, type FormEvent } from 'react';
import { Icon } from '@/components/icon';
import { sendContactForm } from '@/contact-form/action';
import type { FormResult } from '@/contact-form/submit';
import { privacyLink } from '@/content/navigation';
import styles from './contact-form.module.css';

/** A way to reach her outside the form: what is shown and where it links. */
type Way = { text: string; href: string };
type Ways = { phone: Way; email: Way };

const noSubscription = () => () => {};

async function deliver(_previous: FormResult | null, data: FormData): Promise<FormResult> {
  try {
    return await sendContactForm(data);
  } catch {
    // No connection, or a page older than the published version, whose action no longer exists.
    return { status: 'sending-failed' };
  }
}

export function ContactForm({ siteKey, phone, email }: { siteKey: string } & Ways) {
  // False in the delivered HTML and while hydrating. Until then the button is disabled, because the
  // browser would send the form by itself, with the typed text in the address.
  const live = useSyncExternalStore(noSubscription, () => true, () => false);
  const [result, send, sending] = useActionState(deliver, null);
  const form = useRef<HTMLFormElement>(null);
  const turnstile = useRef<TurnstileInstance>(null);
  const errors = result?.status === 'invalid' ? result.errors : {};

  // In the same step as the message, so that nothing typed after the thank-you message is emptied.
  useLayoutEffect(() => {
    if (!result) return;
    // A token works once.
    turnstile.current?.reset();
    if (result.status === 'sent') form.current?.reset();
    if (result.status === 'invalid') form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [result]);

  // Not the form's `action`: React empties the form after every action, also after a failed one.
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => send(data));
  }

  return (
    <>
      <noscript>
        <p className={styles.status}>Do wysłania formularza potrzebny jest JavaScript. Możesz też zadzwonić lub napisać do mnie e-mail.</p>
      </noscript>
      <form ref={form} className={styles.form} onSubmit={onSubmit} noValidate>
        <div>
          <label>
            Imię
            <input name="name" autoComplete="given-name" required maxLength={60} aria-invalid={Boolean(errors.name)} aria-describedby="name-error" />
          </label>
          <FieldError id="name-error" text={errors.name} />
        </div>
        <div>
          <label>
            Adres e-mail
            <input name="email" type="email" autoComplete="email" required maxLength={200} aria-invalid={Boolean(errors.email)} aria-describedby="email-error" />
          </label>
          <FieldError id="email-error" text={errors.email} />
        </div>
        <div>
          <label>
            Wiadomość <span>(opcjonalnie)</span>
            <textarea
              name="message"
              rows={3}
              maxLength={700}
              aria-invalid={Boolean(errors.message)}
              aria-describedby="message-hint message-error"
              placeholder="Np. Kiedy jest najbliższy wolny termin online?"
            />
          </label>
          <FieldError id="message-error" text={errors.message} />
        </div>
        <small id="message-hint">
          Dla swojej prywatności pomiń informacje o zdrowiu i przebiegu leczenia. <a href={privacyLink.href}>Jak przetwarzam dane?</a>
        </small>
        {/* People never see this field; robots fill it. */}
        <label hidden>
          Strona internetowa
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
        <Turnstile ref={turnstile} siteKey={siteKey} options={{ language: 'pl', theme: 'light', size: 'flexible' }} />
        <button type="submit" className="button" disabled={!live || sending}>
          {sending ? 'Wysyłanie…' : 'Wyślij wiadomość'} <Icon name="arrow" />
        </button>
        {/* Emptied while sending, so that the same message is announced again. */}
        <p role="status" className={styles.status}>
          {!sending && result && <Outcome status={result.status} phone={phone} email={email} />}
        </p>
      </form>
    </>
  );
}

function FieldError({ id, text }: { id: string; text: string | undefined }) {
  return text ? (
    <p id={id} className={styles.error}>
      {text}
    </p>
  ) : null;
}

function Outcome({ status, ...ways }: { status: FormResult['status'] } & Ways) {
  switch (status) {
    case 'sent':
      return 'Dziękuję za wiadomość. Odpowiem na podany adres e-mail.';
    case 'invalid':
      return 'Sprawdź zaznaczone pola i spróbuj ponownie.';
    case 'turnstile-failed':
      return (
        <>
          Nie udało się sprawdzić zabezpieczenia przed spamem. Spróbuj ponownie albo skontaktuj się ze mną <PhoneOrEmail {...ways} />.
        </>
      );
    case 'sending-failed':
      return (
        <>
          Nie udało się potwierdzić wysyłki. Skontaktuj się ze mną <PhoneOrEmail {...ways} />.
        </>
      );
    case 'rate-limited':
      return (
        <>
          Za dużo prób. Spróbuj ponownie za kilka minut lub zadzwoń: <a href={ways.phone.href}>{ways.phone.text}</a>.
        </>
      );
  }
}

function PhoneOrEmail({ phone, email }: Ways) {
  return (
    <>
      telefonicznie (<a href={phone.href}>{phone.text}</a>) lub e-mailem (<a href={email.href}>{email.text}</a>)
    </>
  );
}
