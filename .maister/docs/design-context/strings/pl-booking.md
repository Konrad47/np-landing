# Terminy i kalendarz — teksty (pl)

Section texts from assets/content/seed.ndjson; the interface strings are hard-coded in src/sections/booking.tsx, src/booking/calendar.tsx and src/booking/type-picker.tsx; the types from tests/fixtures/booking-types.json (the build reads them from Cal.com).

## Terminy (#terminy)
- **nadtytul:** Terminy
- **naglowek:** Umów *spotkanie*

**opis:**

Sesja online trwa **50 minut**. Zadzwoń lub napisz do mnie, a wspólnie wybierzemy dogodny termin. Potwierdzę go osobiście i podam, jak się połączyć.

Jeśli wolisz spotkać się w Lublinie, powiedz mi o tym od razu.

- **wskazowka:** O najbliższe wolne terminy zapytaj [telefonicznie lub e-mailem](#kontakt).

## Kalendarz rezerwacji (settings)
- wlaczony: false in the seed; true in tests/fixtures/booking-on.ndjson
- linkDoRezerwacji (fixture): https://cal.com/test-gabinet
- a profile link https://cal.com/<user> shows the type picker; a one-event link https://cal.com/<user>/<event> does not

## Rodzaje konsultacji (fixture)
- **Konsultacja online** — 50 min · 150 zł — Rozmowa przez internet o tym, z czym przychodzisz, i o możliwych dalszych krokach.
- **Sesja diagnostyczna** — 90 min · bezpłatnie — Spotkanie testowe: wstępne rozpoznanie trudności i ustalenie planu diagnozy.
- price labels: priceLabel(15000) = "150 zł", priceLabel(1250) = "12,50 zł", priceLabel(0) = "bezpłatnie"

## Interface strings
- Rodzaj konsultacji (label above the type buttons)
- Kalendarz wolnych terminów (aria-label of the card)
- Poprzedni miesiąc / Następny miesiąc (aria-labels)
- month title: "Styczeń 2027"; weekdays: Pn Wt Śr Cz Pt Sb Nd
- Sprawdzam wolne terminy…
- Wolne godziny · czwartek, 7 stycznia
- Brak wolnych godzin w tym miesiącu. Zobacz luty albo zadzwoń lub napisz.
- Brak wolnych godzin w tym miesiącu. Zadzwoń lub napisz.
- Ta godzina została właśnie zarezerwowana. Wybierz inną.
- Wybrany termin · czwartek, 7 stycznia 2027, 10:00 · button "Zarezerwuj"
- Godziny według czasu w Polsce. Przed płatnością przeczytaj regulamin — zasady odwołania i zwrotu.
- Fallback card: button "Zarezerwuj termin"; "Telefon" / "E-mail" rows; "Wolisz zapytać o termin? Zadzwoń lub napisz. Przed płatnością przeczytaj regulamin."

## Prywatność — część o kalendarzu

#### Rezerwacja i płatność online

Gdy rezerwujesz sesję online w kalendarzu na tej stronie, rezerwację przyjmuje serwis Cal.com (Cal.com, Inc., USA). Podajesz w nim imię, adres e-mail i wybrany termin. Płatność obsługuje Stripe (BLIK, Przelewy24 lub karta); nie widzę danych Twojej karty ani konta. Termin trafia do mojego Kalendarza Google, a link do spotkania tworzy Google Meet. Aby pokazać wolne terminy, kalendarz przy każdym wyświetleniu strony głównej łączy Twoją przeglądarkę z serwerami Cal.com w USA, które otrzymują wtedy Twój adres IP i dane przeglądarki.

Podstawą przetwarzania jest wykonanie umowy o konsultację (art. 6 ust. 1 lit. b RODO), a dla dokumentów płatności obowiązek prawny (art. 6 ust. 1 lit. c RODO). Podstawą połączenia z Cal.com przy wyświetlaniu wolnych terminów jest prawnie uzasadniony interes administratora (art. 6 ust. 1 lit. f RODO). Przekazanie danych do USA odbywa się na podstawie standardowych klauzul umownych. Dane rezerwacji przechowuję przez czas potrzebny do przeprowadzenia konsultacji i jej rozliczenia, a dane potwierdzenia płatności przez okres wymagany przepisami podatkowymi.
