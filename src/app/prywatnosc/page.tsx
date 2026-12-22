import { emailSender } from '@/contact-form/email-sender';
import { contactFormSwitch, formSettings } from '@/contact-form/switch';
import { contact } from '@/content/contact';
import { pageMetadata, pages } from '@/lib/site';
import styles from './privacy.module.css';

export const metadata = pageMetadata(pages.privacy);

// A bare page: no header and no footer. The text is chosen at build time from the same switch as
// the form, so the policy names the email service only when the form is on.
export default function PrivacyPage() {
  const formSwitch = contactFormSwitch(formSettings(), emailSender);
  if (formSwitch.on) return <PrivacyWithForm service={formSwitch.sender.service} />;
  return <PrivacyWithoutForm />;
}

function PrivacyWithoutForm() {
  const address = contact.addresses[0];
  return (
    <main className={`wrap section ${styles.privacy}`}>
      <a href="/#kontakt">← Wróć do kontaktu</a>
      <h1>Polityka prywatności</h1>
      <h2>Kto odpowiada za dane?</h2>
      <p>Administratorem danych, które podajesz mi w rozmowie telefonicznej lub e-mailu, jest Natalia Pisarek, {address.street}, {address.city}. W sprawach związanych z prywatnością napisz na <a href={contact.email.href}>{contact.email.text}</a>.</p>
      <h2>Kontakt telefoniczny i e-mailowy</h2>
      <p>Na tej stronie nie ma formularza kontaktowego. Gdy do mnie dzwonisz lub piszesz, otrzymuję Twój numer telefonu albo adres e-mail oraz to, co zechcesz mi przekazać. Te dane służą do odpowiedzi na pytanie lub ustalenia wizyty. Podanie danych jest dobrowolne. Proszę, pomiń informacje o zdrowiu, diagnozach i leczeniu.</p>
      <p>W przypadku umawiania wizyty podstawą przetwarzania jest podjęcie działań na Twoje żądanie przed zawarciem umowy (art. 6 ust. 1 lit. b RODO). W przypadku pozostałej korespondencji i ochrony strony przed nadużyciami podstawą jest prawnie uzasadniony interes administratora (art. 6 ust. 1 lit. f RODO).</p>
      <h2>Gdzie trafiają dane?</h2>
      <p>E-mail od Ciebie dociera do mojej skrzynki w usłudze Gmail, którą prowadzi Google. Stronę udostępnia firma Cloudflare. Przetwarza ona dane techniczne, w tym adres IP, aby dostarczyć stronę i chronić ją przed nadużyciami. W przypadku transferu poza Europejski Obszar Gospodarczy wymagane są odpowiednie zabezpieczenia, np. decyzja o odpowiednim poziomie ochrony lub standardowe klauzule umowne.</p>
      <p>Korespondencję przechowuję przez czas potrzebny do obsługi zgłoszenia i ustalenia wizyty, a jeśli jest potrzebna do dochodzenia lub obrony roszczeń, do upływu terminu ich przedawnienia. Dokumentacja związana z udzielaniem świadczeń podlega odrębnym zasadom.</p>
      <h2>Twoje prawa</h2>
      <p>Możesz poprosić o dostęp do danych, ich poprawienie, usunięcie, ograniczenie przetwarzania i, gdy ma to zastosowanie, przeniesienie danych. Możesz wnieść sprzeciw wobec przetwarzania na podstawie prawnie uzasadnionego interesu oraz skargę do Prezesa Urzędu Ochrony Danych Osobowych.</p>
      <h2>Przeglądanie strony</h2>
      <p>Strona nie korzysta z reklamowych ani analitycznych plików cookie. Nie stosuję profilowania ani zautomatyzowanego podejmowania decyzji. Strona gabinetu nie zapisuje odpowiedzi na pytania z kwestionariuszy. Po przejściu do serwisu zewnętrznego, w tym do formularzy źródłowych, ZnanyLekarz, Instagrama lub Map Google, obowiązują zasady prywatności danego serwisu.</p>
    </main>
  );
}

function PrivacyWithForm({ service }: { service: string }) {
  const address = contact.addresses[0];
  return (
    <main className={`wrap section ${styles.privacy}`}>
      <a href="/#kontakt">← Wróć do kontaktu</a>
      <h1>Polityka prywatności</h1>
      <h2>Kto odpowiada za dane?</h2>
      <p>Administratorem danych podanych w formularzu, e-mailu lub rozmowie telefonicznej jest Natalia Pisarek, {address.street}, {address.city}. W sprawach związanych z prywatnością napisz na <a href={contact.email.href}>{contact.email.text}</a>.</p>
      <h2>Formularz i kontakt bezpośredni</h2>
      <p>Imię, adres e-mail oraz opcjonalna wiadomość służą do odpowiedzi na pytanie lub ustalenia wizyty. Podanie danych jest dobrowolne. Imię i adres e-mail są potrzebne, aby skorzystać z formularza. Możesz również zadzwonić lub napisać bezpośrednio na mój adres e-mail. Proszę, pomiń informacje o zdrowiu, diagnozach i leczeniu.</p>
      <p>W przypadku umawiania wizyty podstawą przetwarzania jest podjęcie działań na Twoje żądanie przed zawarciem umowy (art. 6 ust. 1 lit. b RODO). W przypadku pozostałej korespondencji i ochrony strony przed nadużyciami podstawą jest prawnie uzasadniony interes administratora (art. 6 ust. 1 lit. f RODO).</p>
      <h2>Gdzie trafiają dane?</h2>
      <p>Wiadomość z formularza wysyła do mnie usługa {service}. Dociera ona do mojej skrzynki w usłudze Gmail, którą prowadzi Google. Strona nie zapisuje treści wiadomości. Stronę udostępnia firma Cloudflare. Przetwarza ona dane techniczne, w tym adres IP, aby dostarczyć stronę i chronić ją przed nadużyciami. Formularz zabezpiecza jej usługa Turnstile, która na podstawie danych technicznych przeglądarki sprawdza, czy wiadomości nie wysyła robot. W przypadku transferu poza Europejski Obszar Gospodarczy wymagane są odpowiednie zabezpieczenia, np. decyzja o odpowiednim poziomie ochrony lub standardowe klauzule umowne.</p>
      <p>Korespondencję przechowuję przez czas potrzebny do obsługi zgłoszenia i ustalenia wizyty, a jeśli jest potrzebna do dochodzenia lub obrony roszczeń, do upływu terminu ich przedawnienia. Dokumentacja związana z udzielaniem świadczeń podlega odrębnym zasadom.</p>
      <h2>Twoje prawa</h2>
      <p>Możesz poprosić o dostęp do danych, ich poprawienie, usunięcie, ograniczenie przetwarzania i, gdy ma to zastosowanie, przeniesienie danych. Możesz wnieść sprzeciw wobec przetwarzania na podstawie prawnie uzasadnionego interesu oraz skargę do Prezesa Urzędu Ochrony Danych Osobowych.</p>
      <h2>Przeglądanie strony</h2>
      <p>Strona nie korzysta z reklamowych ani analitycznych plików cookie. Nie stosuję profilowania ani zautomatyzowanego podejmowania decyzji. Strona gabinetu nie zapisuje odpowiedzi na pytania z kwestionariuszy. Po przejściu do serwisu zewnętrznego, w tym do formularzy źródłowych, ZnanyLekarz, Instagrama lub Map Google, obowiązują zasady prywatności danego serwisu.</p>
    </main>
  );
}
