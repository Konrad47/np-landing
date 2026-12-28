# Booking: Terminy, the booking calendar settings and the terms page

Locale: pl (the only one). Harvested from `assets/content/seed.ndjson`, the committed copy of the Sanity content; the build fills `{tokens}` (`src/content/content.ts`) from Dane kontaktowe. Accent marks: `*em*` renders as the rose italic accent; `**strong**` bold; `[text](href)` a link. `> ` lines are formatted (Portable Text) paragraphs.

## terminy

- nadtytul: Terminy
- naglowek:
    > Umów *spotkanie*
- opis:
    > Sesja online trwa **{długość sesji}**. Zadzwoń lub napisz do mnie, a wspólnie wybierzemy dogodny termin. Potwierdzę go osobiście i podam, jak się połączyć.
    > Jeśli wolisz spotkać się w Lublinie, powiedz mi o tym od razu.
- wskazowka:
    > O najbliższe wolne terminy zapytaj [telefonicznie lub e-mailem](#kontakt).

## kalendarzRezerwacji

- wlaczony: false
- prywatnosc:
    > ## Rezerwacja i płatność online
    > Gdy rezerwujesz sesję online w kalendarzu na tej stronie, rezerwację przyjmuje serwis Cal.com (Cal.com, Inc., USA). Podajesz w nim imię, adres e-mail i wybrany termin. Płatność obsługuje Stripe (BLIK, Przelewy24 lub karta); nie widzę danych Twojej karty ani konta. Termin trafia do mojego Kalendarza Google, a link do spotkania tworzy Google Meet. Aby pokazać wolne terminy, kalendarz przy każdym wyświetleniu strony głównej łączy Twoją przeglądarkę z serwerami Cal.com w USA, które otrzymują wtedy Twój adres IP i dane przeglądarki.
    > Podstawą przetwarzania jest wykonanie umowy o konsultację (art. 6 ust. 1 lit. b RODO), a dla dokumentów płatności obowiązek prawny (art. 6 ust. 1 lit. c RODO). Podstawą połączenia z Cal.com przy wyświetlaniu wolnych terminów jest prawnie uzasadniony interes administratora (art. 6 ust. 1 lit. f RODO). Przekazanie danych do USA odbywa się na podstawie standardowych klauzul umownych. Dane rezerwacji przechowuję przez czas potrzebny do przeprowadzenia konsultacji i jej rozliczenia, a dane potwierdzenia płatności przez okres wymagany przepisami podatkowymi.

## regulamin

- wlaczony: false
- tytul: Regulamin
- seoTytul: Regulamin | Natalia Pisarek
- tresc:
    > ## 1. Czego dotyczy regulamin
    > Regulamin opisuje rezerwację i płatność za konsultację psychologiczną online przez kalendarz na stronie. Wizyty w gabinecie w Lublinie umawiam telefonicznie lub e-mailem.
    > ## 2. Konsultacja online
    > Konsultacja trwa {długość sesji} i odbywa się przez Google Meet. Link do spotkania przychodzi w e-mailu z potwierdzeniem rezerwacji. Przypomnienie wysyłam 24 godziny i godzinę przed spotkaniem.
    > ## 3. Rezerwacja i płatność
    > Termin wybierasz w kalendarzu na stronie, a rezerwację kończysz w serwisie Cal.com. Płacisz z góry, BLIK-iem, szybkim przelewem lub kartą. Termin jest potwierdzony dopiero po zaksięgowaniu płatności. Jeśli ten sam termin zostanie opłacony dwa razy, druga osoba otrzyma pełny zwrot albo inny termin.
    > ## 4. Odwołanie i zmiana terminu
    > Termin możesz odwołać lub zmienić najpóźniej 24 godziny przed spotkaniem, przez link w e-mailu z potwierdzeniem. Otrzymasz wtedy pełny zwrot. Przy późniejszym odwołaniu lub nieobecności opłata nie jest zwracana. Jeśli to ja odwołam spotkanie, zaproponuję inny termin albo zwrócę całą kwotę.
    > ## 5. Prawo odstąpienia od umowy
    > Rezerwując termin przypadający w ciągu 14 dni, zgadzasz się na rozpoczęcie usługi przed upływem terminu na odstąpienie i przyjmujesz do wiadomości, że po jej wykonaniu prawo odstąpienia wygasa (art. 38 ustawy o prawach konsumenta). Zgodę zaznaczasz w formularzu rezerwacji.
    > ## 6. Reklamacje
    > Reklamację możesz zgłosić e-mailem na {e-mail}. Odpowiem w ciągu 14 dni.
    > ## 7. Postanowienia końcowe
    > Dane osobowe przetwarzam zgodnie z [polityką prywatności](/prywatnosc). Regulamin obowiązuje od dnia jego opublikowania na stronie.
