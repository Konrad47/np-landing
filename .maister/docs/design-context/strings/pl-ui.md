# Interface strings (pl), hard-coded in components

Not editable in the Studio: these come from the component files named, not from the seed. The site is Polish only (`<html lang="pl">`); there is no i18n catalogue.

## Navigation (src/content/navigation.ts)
- Menu (home page header): O mnie (#o-mnie) · Jak pomagam (#wsparcie) · Diagnoza ADHD (#adhd) · Opinie (#opinie) · Dla pacjenta (/dla-pacjenta) · Artykuły (/artykuly, only while an article is published, after "Dla pacjenta") · FAQ (#faq)
- Kontakt (#kontakt on the home page, /#kontakt elsewhere)
- Polityka prywatności (/prywatnosc) · Regulamin (/regulamin, only while the terms page is on)

## Header (src/components/site-header.tsx)
- Brand: Natalia Pisarek (with the symbol) · nav aria-label "Główne" · menu button aria-label "Menu główne"
- Skip link (home page): Przejdź do treści

## Footer (src/components/site-footer.tsx)
- Full: brand · Dla pacjenta · Artykuły · @psychologowanko (Instagram) · Polityka prywatności · [Regulamin] · Wróć na górę
- Short: brand · @psychologowanko · Artykuły · Polityka prywatności · [Regulamin] · Kontakt
- Legal line when the business details are filled: "<nazwa> · <adres> · NIP <nip> · REGON <regon>"

## Home page sections
- Hero: Umów wizytę · scroll button aria-label "Przewiń do wprowadzenia"
- Intro aria-label: Poznajmy się
- Stats aria-label: Moje doświadczenie
- ADHD: Zapytaj o diagnozę · price line "Pakiet 5 spotkań z diagnozą 1000 zł" (noun by count: spotkanie / spotkania / spotkań)
- Reviews: Poprzednia opinia · Następna opinia (aria-labels) · "5 na 5 gwiazdek" (stars) · Wszystkie opinie na ZnanyLekarz
- Teaser: eyebrow "Artykuły" · Wszystkie artykuły · card link "Czytaj" (aria-label "Czytaj: <tytuł>")
- Contact card: Telefon · E-mail (small labels) · Jak przetwarzam dane?

## Contact form (src/contact-form/contact-form.tsx, schema.ts)
- Labels: Imię · Adres e-mail · Wiadomość (opcjonalnie)
- Placeholder: Np. Kiedy jest najbliższy wolny termin online?
- Hint: Dla swojej prywatności pomiń informacje o zdrowiu i przebiegu leczenia. Jak przetwarzam dane?
- Button: Wyślij wiadomość · while sending: Wysyłanie…
- Field errors: Wpisz imię. · Wpisz imię w jednym wierszu. · Imię może mieć najwyżej 60 znaków. · Sprawdź adres e-mail. · Wiadomość może mieć najwyżej 700 znaków.
- Status: Dziękuję za wiadomość. Odpowiem na podany adres e-mail. · Sprawdź zaznaczone pola i spróbuj ponownie. · Nie udało się sprawdzić zabezpieczenia przed spamem. Spróbuj ponownie albo skontaktuj się ze mną telefonicznie (+48 731 003 886) lub e-mailem (natalia.pisarek.psycholog@gmail.com). · Nie udało się potwierdzić wysyłki. Skontaktuj się ze mną telefonicznie (…) lub e-mailem (…).
- No JavaScript: Do wysłania formularza potrzebny jest JavaScript. Możesz też zadzwonić lub napisać do mnie e-mail.

## Booking
See strings/pl-booking.md (Interface strings).

## Other pages
- /dla-pacjenta: ← Strona główna · Pobierz same karty punktacji (PDF) · filters "Wszystkie" + topics (aria-label "Filtruj według tematu") · "Widoczne skale — N z 10" · card links "<…> (PDF)" with ↓, external links with ↗ · Umów wizytę
- /artykuly: ← Strona główna · filters "Wszystkie" + topics · "Widoczne artykuły — N z 4" · Czytaj · Umów wizytę · list aria-label "Lista artykułów"
- /artykuly/<adres>: ← Artykuły · ← Wszystkie artykuły · Umów wizytę
- /prywatnosc: ← Wróć do kontaktu · /regulamin: ← Wróć do terminów
- 404 (src/app/not-found.tsx): eyebrow "Błąd 404" · "Nie ma *takiej strony*" · buttons "Strona główna" (paper button) and "Kontakt"
