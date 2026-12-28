import dynamic from 'next/dynamic';
import { bookingPageHref } from '@/booking/booking-link';
import type { ConsultationType } from '@/booking/consultation-types';
import { bookingSwitch } from '@/booking/switch';
import { TypePicker } from '@/booking/type-picker';
import { DirectContact } from '@/components/direct-contact';
import { Icon } from '@/components/icon';
import { InlineRichText, RichText } from '@/components/rich-text';
import { Wave } from '@/components/wave';
import { bookingTypes, kalendarzRezerwacji, terminy } from '@/content/content';
import { termsLink } from '@/content/navigation';
import styles from './booking.module.css';

// The condition is settled at build time, so a build with the calendar off, or with Terminy hidden,
// contains none of its code.
const BookingCalendar =
  process.env.BOOKING_CALENDAR === 'on' ? dynamic(() => import('@/booking/booking-calendar').then((module) => module.BookingCalendar)) : null;

export function Booking() {
  const booking = bookingSwitch(kalendarzRezerwacji);
  // A one-event link reads no types. A profile without a public one books through its page alone.
  const types = booking.on && !booking.event ? bookingTypes : [];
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
            {BookingCalendar && (booking.event || types.length > 0) ? (
              <BookingCalendar
                user={booking.user}
                event={booking.event}
                types={types}
                fallback={<Fallback user={booking.user} event={booking.event} types={types} />}
                termsHref={termsLink.href}
              />
            ) : (
              <Fallback user={booking.user} event={booking.event} types={types} />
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

/**
 * The card in the delivered HTML: the only one without JavaScript, and the one that comes back when Cal.com fails.
 * With a profile link, each type links to its own Cal.com page and the button to the profile.
 */
function Fallback({ user, event, types }: { user: string; event?: string; types: ConsultationType[] }) {
  return (
    <div className={`card ${styles.card} ${styles.fallback}`}>
      {types.length > 0 && <TypePicker user={user} types={types} />}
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
