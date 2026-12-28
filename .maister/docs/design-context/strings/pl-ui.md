# UI strings (pl) — written in the components

Source: the `.tsx` files named per group. The site has one locale, Polish (`<html lang="pl">`); there
is no i18n catalogue. Editable copy lives in Sanity (committed copy `assets/content/seed.ndjson`,
see `pl-home.md` and `pl-pages.md`); the strings below are fixed in code.

## Navigation (`src/content/navigation.ts`, `site-header.tsx`, `site-footer.tsx`)

- Menu, in order (each leaves while its part is hidden): O mnie `#o-mnie` · Jak pomagam `#wsparcie` · Diagnoza ADHD `#adhd` · Opinie `#opinie` · Dla pacjenta `/dla-pacjenta` · Artykuły `/artykuly` · FAQ `#faq`
- Header button: Kontakt (`#kontakt` on the home page, `/#kontakt` elsewhere); menu button aria-label "Menu główne"; nav aria-label "Główne"
- Brand: Natalia Pisarek
- Skip link: Przejdź do treści
- Footer: Dla pacjenta · Artykuły · @psychologowanko (aria "Instagram @psychologowanko") · Polityka prywatności · Regulamin · Wróć na górę · Kontakt
- Footer legal line: `{firma} · {adres} · NIP {nip} · REGON {regon}`

## Buttons and links

- Umów wizytę (hero, end blocks; → `#terminy`, or `#kontakt` while Terminy is hidden)
- Przewiń do wprowadzenia / Przewiń do następnej sekcji (hero scroll cue, aria-label)
- Zapytaj o diagnozę (Diagnoza ADHD → `#kontakt`)
- Wszystkie opinie na ZnanyLekarz; Poprzednia opinia / Następna opinia (aria); "5 na 5 gwiazdek" (aria of ★★★★★)
- Wszystkie artykuły; Czytaj (aria "Czytaj: {tytuł}"); Wszystkie artykuły (back, article page); Artykuły (band back link)
- Strona główna (band back link, 404 button)
- Pobierz same karty punktacji (PDF)
- ← Wróć do kontaktu (privacy page; terms page while Terminy is hidden) / ← Wróć do terminów (terms page)
- Jak przetwarzam dane? (after the contact hint)

## Liczby (`src/sections/stats.tsx`)

- aria-label of the list: Moje doświadczenie

## Contact card (`src/sections/contact.tsx`, `src/components/direct-contact.tsx`)

- Row labels: Telefon · E-mail

## Contact form (`src/contact-form/contact-form.tsx`, `schema.ts`)

- Labels: Imię · Adres e-mail · Wiadomość (opcjonalnie)
- Placeholder: Np. Kiedy jest najbliższy wolny termin online?
- Hint: Dla swojej prywatności pomiń informacje o zdrowiu i przebiegu leczenia. Jak przetwarzam dane?
- Button: Wyślij wiadomość / Wysyłanie…
- No JavaScript: Do wysłania formularza potrzebny jest JavaScript. Możesz też zadzwonić lub napisać do mnie e-mail.
- Field errors: Wpisz imię. · Wpisz imię w jednym wierszu. · Imię może mieć najwyżej 60 znaków. · Sprawdź adres e-mail. · Wiadomość może mieć najwyżej 700 znaków.
- Outcomes:
  - sent: Dziękuję za wiadomość. Odpowiem na podany adres e-mail.
  - invalid: Sprawdź zaznaczone pola i spróbuj ponownie.
  - turnstile-failed: Nie udało się sprawdzić zabezpieczenia przed spamem. Spróbuj ponownie albo skontaktuj się ze mną telefonicznie ({telefon}) lub e-mailem ({e-mail}).
  - sending-failed: Nie udało się potwierdzić wysyłki. Skontaktuj się ze mną telefonicznie ({telefon}) lub e-mailem ({e-mail}).
  - rate-limited: Za dużo prób. Spróbuj ponownie za kilka minut lub zadzwoń: {telefon}.
- E-mail sent to the practice: subject "Wiadomość ze strony", sender name "Formularz ze strony", body "Imię: … / E-mail: … / (bez wiadomości)".

## Booking (`src/sections/booking.tsx`, `src/booking/*`)

- Fallback card: Zarezerwuj termin · Wolisz zapytać o termin? Zadzwoń lub napisz. Przed płatnością przeczytaj regulamin.
- Type picker: Rodzaj konsultacji; line under a type "50 min · 150 zł", free type "bezpłatnie"
- Calendar: aria "Kalendarz wolnych terminów"; Poprzedni miesiąc / Następny miesiąc (aria); weekdays Pn Wt Śr Cz Pt Sb Nd; month title "Styczeń 2027"
- Sprawdzam wolne terminy…
- Wolne godziny · czwartek, 7 stycznia
- Wybrany termin — "czwartek, 7 stycznia 2027, 10:00" — Zarezerwuj
- Brak wolnych godzin w tym miesiącu. Zobacz {miesiąc} albo zadzwoń lub napisz. (last month: "Zadzwoń lub napisz.")
- Ta godzina została właśnie zarezerwowana. Wybierz inną.
- Godziny według czasu w Polsce. Przed płatnością przeczytaj regulamin — zasady odwołania i zwrotu.

## Catalogues (`src/patient/scale-catalogue.tsx`, `src/articles/article-catalogue.tsx`)

- First filter: Wszystkie; group aria "Filtruj według tematu"
- Count: Widoczne skale — {n} z {m} · Widoczne artykuły — {n} z {m}
- Scale links: "{tekst} ↗" outside, "{co zawiera PDF} (PDF) ↓" download
- Article list aria: Lista artykułów

## Diagnoza ADHD price line (`src/sections/adhd.tsx`)

- Pakiet {liczba} {spotkanie|spotkania|spotkań} z diagnozą **{cena} zł**
