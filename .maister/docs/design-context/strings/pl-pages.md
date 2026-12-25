# Other pages: Dla pacjenta, questionnaires, Artykuły page texts, privacy, 404, SEO

Locale: pl (the only one). Harvested from `assets/content/seed.ndjson`, the committed copy of the Sanity content; the build fills `{tokens}` (`src/content/content.ts`) from Dane kontaktowe. Accent marks: `*em*` renders as the rose italic accent; `**strong**` bold; `[text](href)` a link. `> ` lines are formatted (Portable Text) paragraphs.

## dlaPacjenta

- naglowek:
    > Dla *pacjenta*
- wstep: Wybierz kwestionariusz, odpowiedz na pytania i sprawdź, jak obliczyć wynik.
- naglowekSekcji:
    > Kwestionariusze *i skale*
- opis:
    > Kwestionariusze pomagają w badaniu przesiewowym lub ocenie nasilenia objawów. **Wynik nie jest diagnozą i nie zastępuje rozmowy ze specjalistą zdrowia psychicznego.**
    > **OCI, PGSI, MDQ, LSAS i PHQ-9** możesz wypełnić w czytniku PDF lub wydrukować. Wynik obliczysz samodzielnie według instrukcji. ITQ i DUDIT też zawierają pytania. Przy pozostałych skalach otwórz pytania u źródła. Strona nie zbiera Twoich odpowiedzi.
- zakonczenie: Chcesz omówić swój wynik lub dowiedzieć się, jak przebiega diagnoza? Zapraszam na konsultację.

## kwestionariusze

- kwestionariusze:
    - [1]
        - skrot: ASRS v1.1
        - identyfikator: asrs
        - pelnaNazwa: ADHD u dorosłych
        - temat: ADHD i autyzm
        - zakres: 18 pytań · ostatnie 6 miesięcy
        - opis: Odpowiedz na pytania z części A i B. Do wyniku przesiewowego wlicz tylko pierwsze sześć odpowiedzi. Pozostałe warto omówić na konsultacji.
        - autorzy: WHO, L. Adler, R.C. Kessler, T. Spencer i zespół
        - coZawieraPdf: Karta odpowiedzi i punktacja
        - plikPdf: (file file@file://./materialy/asrs.pdf)
        - linki:
            - [1]
                - tekst: Otwórz 18 pytań (PDF)
                - adres: https://e-psycholog.com.pl/wp-content/uploads/2026/11/ASRS_e_Psycholog_wyjustowana_z_zastrzezeniem.pdf
    - [2]
        - skrot: AQ
        - identyfikator: aq
        - pelnaNazwa: Cechy spektrum autyzmu
        - temat: ADHD i autyzm
        - zakres: 50 stwierdzeń · osoby dorosłe
        - opis: Przeczytaj przykłady, a potem zaznacz, na ile zgadzasz się z każdym z 50 stwierdzeń. Przykładów nie wliczaj do wyniku.
        - autorzy: S. Baron-Cohen, S. Wheelwright, R. Skinner, J. Martin i E. Clubley
        - coZawieraPdf: Karta odpowiedzi i punktacja
        - plikPdf: (file file@file://./materialy/aq.pdf)
        - linki:
            - [1]
                - tekst: Otwórz 50 stwierdzeń (PDF)
                - adres: https://docs.autismresearchcentre.com/tests/AQ_Polish.pdf
    - [3]
        - skrot: PHQ-9
        - identyfikator: phq-9
        - pelnaNazwa: Objawy depresji
        - temat: Nastrój i emocje
        - zakres: 9 pytań · ostatnie 2 tygodnie
        - opis: Oceń nastrój, sen i energię. Jeśli pojawiają się myśli o śmierci lub zrobieniu sobie krzywdy, pilnie poszukaj pomocy niezależnie od wyniku.
        - autorzy: R.L. Spitzer, J.B.W. Williams, K. Kroenke i wsp.
        - coZawieraPdf: Pytania i punktacja
        - plikPdf: (file file@file://./materialy/phq-9.pdf)
    - [4]
        - skrot: MDQ
        - identyfikator: mdq
        - pelnaNazwa: Zmiany nastroju i energii
        - temat: Nastrój i emocje
        - zakres: 13 objawów i 4 pytania dodatkowe · całe życie
        - opis: Zaznacz, jakie zmiany nastroju i energii zauważasz u siebie. Sprawdź, czy występowały w tym samym czasie i jak wpływały na Twoje życie.
        - autorzy: R.M.A. Hirschfeld i wsp.
        - coZawieraPdf: Pytania i punktacja
        - plikPdf: (file file@file://./materialy/mdq.pdf)
    - [5]
        - skrot: ITQ
        - identyfikator: itq
        - pelnaNazwa: Reakcje po traumie
        - temat: Lęk i stres
        - zakres: Opis wydarzenia i 18 ocen · dwie części
        - opis: Formularz zawiera pytania o trudne doświadczenie, emocje i relacje. Jeśli poczujesz zbyt duże napięcie, przerwij i poszukaj wsparcia.
        - autorzy: M. Cloitre i wsp.
        - coZawieraPdf: Pytania i punktacja
        - plikPdf: (file file@file://./materialy/itq.pdf)
    - [6]
        - skrot: OCI
        - identyfikator: oci
        - pelnaNazwa: Natrętne myśli i czynności
        - temat: Lęk i stres
        - zakres: 42 stwierdzenia · ostatni miesiąc
        - opis: Oceń, jak bardzo poszczególne myśli i czynności przeszkadzały Ci w ostatnim miesiącu. Na końcu znajdziesz klucz do siedmiu podskal.
        - autorzy: E.B. Foa, M.J. Kozak, P.M. Salkovskis, M.E. Coles i N. Amir
        - coZawieraPdf: Pytania i punktacja
        - plikPdf: (file file@file://./materialy/oci.pdf)
    - [7]
        - skrot: BSL-23
        - identyfikator: bsl-23
        - pelnaNazwa: Nasilenie objawów borderline
        - temat: Nastrój i emocje
        - zakres: 23 pozycje · ostatni tydzień
        - opis: Oblicz średnią i sprawdź nasilenie trudności. Skala zawiera pytania o samouszkodzenia. Wybierz odpowiadającą Ci formę językową.
        - autorzy: M. Bohus i wsp.
        - coZawieraPdf: Karta odpowiedzi i punktacja
        - plikPdf: (file file@file://./materialy/bsl-23.pdf)
        - linki:
            - [1]
                - tekst: Pytania w wersji żeńskiej (PDF)
                - adres: https://www.zi-mannheim.de/fileadmin/user_upload/downloads/forschung/PSM_downloads/BSL_23_PL_female.pdf
            - [2]
                - tekst: Pytania w wersji męskiej (PDF)
                - adres: https://www.zi-mannheim.de/fileadmin/user_upload/downloads/forschung/PSM_downloads/BSL_23_PL_male.pdf
    - [8]
        - skrot: LSAS
        - identyfikator: lsas
        - pelnaNazwa: Lęk społeczny
        - temat: Lęk i stres
        - zakres: 24 sytuacje · ostatni tydzień
        - opis: Przy każdej sytuacji oceń osobno lęk i unikanie. Na ostatniej stronie znajdziesz miejsce na obie sumy oraz wynik łączny.
        - autorzy: M.R. Liebowitz
        - coZawieraPdf: Pytania i punktacja
        - plikPdf: (file file@file://./materialy/lsas.pdf)
    - [9]
        - skrot: DUDIT
        - identyfikator: dudit
        - pelnaNazwa: Używanie substancji
        - temat: Substancje i hazard
        - zakres: 11 pytań · bez alkoholu
        - opis: Na pierwszej stronie znajdziesz pytania, na drugiej wykaz substancji, a na trzeciej instrukcję obliczania wyniku.
        - autorzy: A.H. Berman, H. Bergman, T. Palmstierna i F. Schlyter
        - coZawieraPdf: Pytania i punktacja
        - plikPdf: (file file@file://./materialy/dudit.pdf)
    - [10]
        - skrot: PGSI
        - identyfikator: pgsi
        - pelnaNazwa: Hazard i jego konsekwencje
        - temat: Substancje i hazard
        - zakres: 9 pytań · ostatnie 12 miesięcy
        - opis: Zaznacz, jak często zdarzały Ci się opisane sytuacje związane z hazardem. Sprawdź, jak obliczyć wynik i kiedy warto poszukać wsparcia.
        - autorzy: J. Ferris i H. Wynne
        - coZawieraPdf: Pytania i punktacja
        - plikPdf: (file file@file://./materialy/pgsi.pdf)
- kartyPunktacji: (file file@file://./materialy/punktacja.pdf)

## artykulyStrona

- naglowek:
    > Arty*kuły*
- wstep: Krótkie teksty o lęku, ADHD, śnie i o tym, jak wygląda praca z psychologiem.
- naglowekZajawki:
    > Najnowsze *teksty*
- zakonczenie: Chcesz porozmawiać o tym, co przeczytałaś lub przeczytałeś? Zapraszam na konsultację.
- seoTytul: Artykuły o lęku, ADHD i śnie | Natalia Pisarek
- seoOpis: Krótkie teksty psycholożki z Lublina o lęku, ADHD u dorosłych, śnie i pierwszej wizycie u psychologa.

## prywatnosc

- tytul: Polityka prywatności
- bezFormularza:
    > ## Kto odpowiada za dane?
    > Administratorem danych, które podajesz mi w rozmowie telefonicznej lub e-mailu, jest Natalia Pisarek, {adres}. W sprawach związanych z prywatnością napisz na {e-mail}.
    > ## Kontakt telefoniczny i e-mailowy
    > Na tej stronie nie ma formularza kontaktowego. Gdy do mnie dzwonisz lub piszesz, otrzymuję Twój numer telefonu albo adres e-mail oraz to, co zechcesz mi przekazać. Te dane służą do odpowiedzi na pytanie lub ustalenia wizyty. Podanie danych jest dobrowolne. Proszę, pomiń informacje o zdrowiu, diagnozach i leczeniu.
    > W przypadku umawiania wizyty podstawą przetwarzania jest podjęcie działań na Twoje żądanie przed zawarciem umowy (art. 6 ust. 1 lit. b RODO). W przypadku pozostałej korespondencji i ochrony strony przed nadużyciami podstawą jest prawnie uzasadniony interes administratora (art. 6 ust. 1 lit. f RODO).
    > ## Gdzie trafiają dane?
    > E-mail od Ciebie dociera do mojej skrzynki w usłudze Gmail, którą prowadzi Google. Stronę udostępnia firma Cloudflare. Przetwarza ona dane techniczne, w tym adres IP, aby dostarczyć stronę i chronić ją przed nadużyciami. W przypadku transferu poza Europejski Obszar Gospodarczy wymagane są odpowiednie zabezpieczenia, np. decyzja o odpowiednim poziomie ochrony lub standardowe klauzule umowne.
    > Korespondencję przechowuję przez czas potrzebny do obsługi zgłoszenia i ustalenia wizyty, a jeśli jest potrzebna do dochodzenia lub obrony roszczeń, do upływu terminu ich przedawnienia. Dokumentacja związana z udzielaniem świadczeń podlega odrębnym zasadom.
    > ## Twoje prawa
    > Możesz poprosić o dostęp do danych, ich poprawienie, usunięcie, ograniczenie przetwarzania i, gdy ma to zastosowanie, przeniesienie danych. Możesz wnieść sprzeciw wobec przetwarzania na podstawie prawnie uzasadnionego interesu oraz skargę do Prezesa Urzędu Ochrony Danych Osobowych.
    > ## Przeglądanie strony
    > Strona nie korzysta z reklamowych ani analitycznych plików cookie. Nie stosuję profilowania ani zautomatyzowanego podejmowania decyzji. Strona gabinetu nie zapisuje odpowiedzi na pytania z kwestionariuszy. Po przejściu do serwisu zewnętrznego, w tym do formularzy źródłowych, ZnanyLekarz, Instagrama lub Map Google, obowiązują zasady prywatności danego serwisu.
- zFormularzem:
    > ## Kto odpowiada za dane?
    > Administratorem danych podanych w formularzu, e-mailu lub rozmowie telefonicznej jest Natalia Pisarek, {adres}. W sprawach związanych z prywatnością napisz na {e-mail}.
    > ## Formularz i kontakt bezpośredni
    > Imię, adres e-mail oraz opcjonalna wiadomość służą do odpowiedzi na pytanie lub ustalenia wizyty. Podanie danych jest dobrowolne. Imię i adres e-mail są potrzebne, aby skorzystać z formularza. Możesz również zadzwonić lub napisać bezpośrednio na mój adres e-mail. Proszę, pomiń informacje o zdrowiu, diagnozach i leczeniu.
    > W przypadku umawiania wizyty podstawą przetwarzania jest podjęcie działań na Twoje żądanie przed zawarciem umowy (art. 6 ust. 1 lit. b RODO). W przypadku pozostałej korespondencji i ochrony strony przed nadużyciami podstawą jest prawnie uzasadniony interes administratora (art. 6 ust. 1 lit. f RODO).
    > ## Gdzie trafiają dane?
    > Wiadomość z formularza wysyła do mnie usługa {usługa e-mail}. Dociera ona do mojej skrzynki w usłudze Gmail, którą prowadzi Google. Strona nie zapisuje treści wiadomości. Stronę udostępnia firma Cloudflare. Przetwarza ona dane techniczne, w tym adres IP, aby dostarczyć stronę i chronić ją przed nadużyciami. Formularz zabezpiecza jej usługa Turnstile, która na podstawie danych technicznych przeglądarki sprawdza, czy wiadomości nie wysyła robot. W przypadku transferu poza Europejski Obszar Gospodarczy wymagane są odpowiednie zabezpieczenia, np. decyzja o odpowiednim poziomie ochrony lub standardowe klauzule umowne.
    > Korespondencję przechowuję przez czas potrzebny do obsługi zgłoszenia i ustalenia wizyty, a jeśli jest potrzebna do dochodzenia lub obrony roszczeń, do upływu terminu ich przedawnienia. Dokumentacja związana z udzielaniem świadczeń podlega odrębnym zasadom.
    > ## Twoje prawa
    > Możesz poprosić o dostęp do danych, ich poprawienie, usunięcie, ograniczenie przetwarzania i, gdy ma to zastosowanie, przeniesienie danych. Możesz wnieść sprzeciw wobec przetwarzania na podstawie prawnie uzasadnionego interesu oraz skargę do Prezesa Urzędu Ochrony Danych Osobowych.
    > ## Przeglądanie strony
    > Strona nie korzysta z reklamowych ani analitycznych plików cookie. Nie stosuję profilowania ani zautomatyzowanego podejmowania decyzji. Strona gabinetu nie zapisuje odpowiedzi na pytania z kwestionariuszy. Po przejściu do serwisu zewnętrznego, w tym do formularzy źródłowych, ZnanyLekarz, Instagrama lub Map Google, obowiązują zasady prywatności danego serwisu.

## strona404

- nadtytul: Błąd 404
- naglowek:
    > Nie ma *takiej strony*
- opis: Adres mógł się zmienić albo wkradła się do niego literówka.

## ustawieniaSeo

- stronaGlowna:
    - tytul: Psycholog Lublin i online | Psychoterapia CBT – Natalia Pisarek
    - opis: Natalia Pisarek, psycholożka w Lublinie. Psychoterapia CBT głównie online, konsultacje w gabinecie i diagnoza ADHD u dorosłych. Poznaj mnie i zapytaj o termin.
    - tytulUdostepniania: W drodze do siebie | Natalia Pisarek
    - opisUdostepniania: Psychoterapia CBT, wsparcie psychologiczne i diagnoza ADHD u dorosłych. Spotkania online i w Lublinie.
- dlaPacjenta:
    - tytul: Kwestionariusze przesiewowe i skale | Natalia Pisarek
    - opis: Materiały dla dorosłych do pobrania w PDF. Sprawdź sposób liczenia, progi i autorów ASRS, AQ, DUDIT, ITQ, MDQ, OCI, PGSI, PHQ-9, BSL-23 i LSAS.
- prywatnosc:
    - tytul: Polityka prywatności | Natalia Pisarek
- strona404:
    - tytul: Nie ma takiej strony | Natalia Pisarek
- opisObrazka: Dwie osoby pomagają sobie na skalistym zboczu, w tle góry o zachodzie słońca
- daneWyszukiwarek:
    - zawod: Psycholożka, psychoterapeutka CBT w trakcie szkolenia
    - uczelnia: Katolicki Uniwersytet Lubelski
    - towarzystwo: Polskie Towarzystwo Terapii Poznawczej i Behawioralnej
    - usluga1: Psychoterapia poznawczo-behawioralna online i w Lublinie
    - usluga2: Konsultacje psychologiczne
