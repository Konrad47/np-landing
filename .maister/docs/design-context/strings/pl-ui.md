# Interface strings written in the code

Locale: pl. These are not in Sanity: they are written in the components named below.

## Navigation (`src/content/navigation.ts`)

- Header menu (home page, in order): O mnie (`#o-mnie`) · Jak pomagam (`#wsparcie`) · Diagnoza ADHD (`#adhd`) · Opinie (`#opinie`) · Dla pacjenta (`/dla-pacjenta`) · [Artykuły (`/artykuly`), only while an article is published] · FAQ (`#faq`)
- Header button: Kontakt (`#kontakt` on the home page, `/#kontakt` elsewhere); menu button label "Menu główne"; nav label "Główne"
- Footer, full (home): Natalia Pisarek · Dla pacjenta · Artykuły · @psychologowanko · Polityka prywatności · [Regulamin, only while the terms page is on] · Wróć na górę
- Footer, short (other pages): Natalia Pisarek · @psychologowanko · Artykuły · Polityka prywatności · [Regulamin] · Kontakt
- Footer business line (only when Dane firmy are filled): `<nazwa> · <adres> · NIP <nip>[ · REGON <regon>]`
- Skip link: Przejdź do treści

## Home page sections

- Hero button: Umów wizytę (calendar icon, to `#terminy`); scroll circle label "Przewiń do wprowadzenia"
- Intro region label: Poznajmy się
- Stats list label: Moje doświadczenie
- ADHD price line: `Pakiet 5 spotkań z diagnozą` + **1000 zł**; link: Zapytaj o diagnozę
- Reviews: stars "★★★★★" (label "5 na 5 gwiazdek"), buttons "Poprzednia opinia" / "Następna opinia", link "Wszystkie opinie na ZnanyLekarz"
- Latest articles: eyebrow "Artykuły", button "Wszystkie artykuły", card link "Czytaj"
- Contact address list: phone, e-mail, Instagram, two practice addresses (Lublin) with map links
- Contact card: caption labels "Telefon", "E-mail"; hint link "Jak przetwarzam dane?"

## Booking section (`src/sections/booking.tsx`, `src/booking/calendar.tsx`)

- Calendar off (default): card with the `terminy.wskazowka` sentence only.
- Fallback card (calendar on, before scripts run or after Cal.com fails): sentence, button "Zarezerwuj termin", Telefon / E-mail rows, `small`: "Wolisz zapytać o termin? Zadzwoń lub napisz. Przed płatnością przeczytaj regulamin."
- Calendar group label: Kalendarz wolnych terminów
- Month buttons: Poprzedni miesiąc / Następny miesiąc; month title e.g. "Styczeń 2027"
- Weekdays: Pn Wt Śr Cz Pt Sb Nd (Monday first)
- Day button label e.g. "czwartek, 7 stycznia 2027"
- Loading: Sprawdzam wolne terminy…
- Hours label: Wolne godziny · czwartek, 7 stycznia; hour pills e.g. "9:00", "10:00"
- No hours: "Brak wolnych godzin w tym miesiącu. Zobacz luty albo zadzwoń lub napisz." (without a next month: "Brak wolnych godzin w tym miesiącu. Zadzwoń lub napisz.")
- Hour taken while away: Ta godzina została właśnie zarezerwowana. Wybierz inną.
- Chosen term: label "Wybrany termin", value e.g. "czwartek, 7 stycznia 2027, 10:00", button "Zarezerwuj"
- Footnote: Godziny według czasu w Polsce. Przed płatnością przeczytaj regulamin — zasady odwołania i zwrotu.

## Contact form (`src/contact-form/contact-form.tsx`, `schema.ts`; only when CONTACT_FORM=on)

- Labels: Imię · Adres e-mail · Wiadomość (opcjonalnie); placeholder "Np. Kiedy jest najbliższy wolny termin online?"
- Hint: Dla swojej prywatności pomiń informacje o zdrowiu i przebiegu leczenia. Jak przetwarzam dane?
- Button: Wyślij wiadomość / Wysyłanie…
- Field errors: Wpisz imię. · Wpisz imię w jednym wierszu. · Imię może mieć najwyżej 60 znaków. · Sprawdź adres e-mail. · Wiadomość może mieć najwyżej 700 znaków.
- Outcomes: Dziękuję za wiadomość. Odpowiem na podany adres e-mail. · Sprawdź zaznaczone pola i spróbuj ponownie. · Nie udało się sprawdzić zabezpieczenia przed spamem. Spróbuj ponownie albo skontaktuj się ze mną telefonicznie (…) lub e-mailem (…). · Nie udało się potwierdzić wysyłki. Skontaktuj się ze mną telefonicznie (…) lub e-mailem (…).
- No JavaScript: Do wysłania formularza potrzebny jest JavaScript. Możesz też zadzwonić lub napisać do mnie e-mail.

## Other pages

- Title bands: "← Strona główna" (back icon); article page "← Artykuły"; article end "← Wszystkie artykuły"
- Privacy page back link: ← Wróć do kontaktu; terms page back link: ← Wróć do terminów
- Dla pacjenta: button "Pobierz same karty punktacji (PDF)"; filter group "Filtruj według tematu", first filter "Wszystkie"; count "Widoczne skale — 10 z 10"; card links end with "(PDF)" ↓ or ↗
- Artykuły: list label "Lista artykułów"; count "Widoczne artykuły — 4 z 4"
- End blocks: button "Umów wizytę"
- 404: buttons "Strona główna" and "Kontakt"
