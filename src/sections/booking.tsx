import dynamic from 'next/dynamic';
import { bookingPageHref } from '@/booking/booking-link';
import { bookingSwitch } from '@/booking/switch';
import { DirectContact } from '@/components/direct-contact';
import { Icon } from '@/components/icon';
import { InlineRichText, RichText } from '@/components/rich-text';
import { Wave } from '@/components/wave';
import { kalendarzRezerwacji, terminy } from '@/content/content';
import { termsLink } from '@/content/navigation';
import styles from './booking.module.css';

// The condition is settled at build time, so a build with the calendar off contains none of its code.
const BookingCalendar =
  process.env.BOOKING_CALENDAR === 'on' ? dynamic(() => import('@/booking/booking-calendar').then((module) => module.BookingCalendar)) : null;

export function Booking() {
  const booking = bookingSwitch(kalendarzRezerwacji);
  return (
    <section id="terminy" className={`section ${styles.booking}`}>
      <Wave edge="upper" mirrored />
      <div className="wrap split">
        <div data-reveal>
          <p className="eyebrow">{terminy.nadtytul}</p>
          <h2>
            <InlineRichText block={terminy.naglowek[0]} />
          </h2>
          <RichText blocks={terminy.opis} />
        </div>
        {booking.on ? (
          <div data-reveal>
            {BookingCalendar ? (
              <BookingCalendar
                user={booking.user}
                event={booking.event}
                fallback={<Fallback user={booking.user} event={booking.event} />}
                termsHref={termsLink.href}
              />
            ) : (
              <Fallback user={booking.user} event={booking.event} />
            )}
          </div>
        ) : (
          <div className={`card ${styles.card}`} data-reveal>
            <Icon name="calendar" className={styles.icon} />
            <RichText blocks={terminy.wskazowka} className={styles.sentence} />
          </div>
        )}
      </div>
    </section>
  );
}

/** The card in the delivered HTML: the only one without JavaScript, and the one that comes back when Cal.com fails. */
function Fallback({ user, event }: { user: string; event: string }) {
  return (
    <div className={`card ${styles.card} ${styles.fallback}`}>
      <Icon name="calendar" className={styles.icon} />
      <RichText blocks={terminy.wskazowka} className={styles.sentence} />
      <a className="button" href={bookingPageHref({ user, event })}>
        Zarezerwuj termin
        <Icon name="arrow" />
      </a>
      <div className={styles.direct}>
        <DirectContact />
      </div>
      <small>
        Wolisz zapytać o termin? Zadzwoń lub napisz. Przed płatnością przeczytaj <a href={termsLink.href}>regulamin</a>.
      </small>
    </div>
  );
}
