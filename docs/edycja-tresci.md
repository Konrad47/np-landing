# Jak zmieniać treści na stronie

Teksty strony zmienia Pani w edytorze Sanity, pod adresem, który dostała od programisty (w formie `nazwa.sanity.studio`). Zaloguj się tym samym kontem, którym przyjęła Pani zaproszenie.

## Jak to działa

Zmiana trafia na stronę w dwóch krokach:

1. W sekcji albo artykule kliknij **Opublikuj**. To zapisuje zmianę, ale jeszcze nie wysyła jej na stronę. Można tak opublikować kilka sekcji i artykułów po kolei.
2. Gdy skończysz, otwórz pierwszą pozycję na liście, **Opublikuj zmiany na stronie**, i kliknij przycisk o tej samej nazwie. Wszystkie opublikowane zmiany trafiają na stronę razem, po około 5–6 minutach.

Na tej samej stronie widać, kiedy ostatnio wysłano zmiany, co opublikowano od tego czasu i które dokumenty mają jeszcze nieopublikowaną wersję roboczą. Wersja robocza nie trafia na stronę, dopóki jej nie opublikujesz.

Jeśli po 10 minutach od kliknięcia przycisku zmiany nie widać, napisz do programisty.

## Kolejność dokumentów

Na liście **Treści** pierwsza pozycja to **Opublikuj zmiany na stronie** (patrz wyżej). Pod kreską jest **Strona główna – sekcje**. W niej sekcje strony głównej są ułożone tak, jak na stronie, od góry do dołu: Powitanie, Cytat, O mnie, Liczby, Jak pomagam, Diagnoza ADHD, Opinie (nagłówek), FAQ (nagłówek), Terminy, Kalendarz rezerwacji, Kontakt. Pod nią są strony: Dla pacjenta, Artykuły – strona, Polityka prywatności, Regulamin, Strona 404, po kresce Artykuły i Tematy artykułów, a po drugiej kresce Dane kontaktowe, Opinie, Kwestionariusze, Pytania FAQ i Ustawienia SEO.

Każda pozycja to jeden dokument. Nie tworzy się nowych dokumentów i nie usuwa się ich. Wyjątkiem są artykuły i tematy artykułów, które dodaje się i usuwa w ich własnych listach (patrz sekcja Artykuły). Dokument **Artykuły – strona** jest jednym z dokumentów stron i nie jest tworzony ani usuwany.

## Formatowanie tekstu

W tekście można zaznaczyć słowa i użyć jednej z trzech opcji:

- **Akcent**: wyróżnia słowa w nagłówku, na przykład „Diagnoza ADHD *u dorosłych*”.
- **Pogrubienie**: pogrubia fragment w akapicie.
- **Link**: zamienia zaznaczony fragment w odnośnik. Adres wpisuje się pełny, na przykład `https://…`.

Innych formatów (kolorów, dużych liter) nie ma. Listy punktowane i numerowane są tylko w treści artykułu (patrz sekcja Artykuły). Nie wklejaj tekstu z innych stron, bo może przynieść ukryte formatowanie. Lepiej przepisać go ręcznie.

## Znaczniki

W niektórych tekstach są stałe fakty, które wpisuje się w postaci znacznika w nawiasach klamrowych. Strona wstawia do nich wartość sama, więc zmieniając ją w jednym miejscu, zmienia ją na całej stronie.

- `{od roku}`: rok, od którego pracuje Pani w zawodzie. W Dane kontaktowe, pole „Pracuję od roku”, na przykład 2022. W tekście: „Pracuję od {od roku} roku” → „Pracuję od 2022 roku”.
- `{długość sesji}`: w Dane kontaktowe, pole „Długość sesji”, na przykład „50 minut”. W tekście: „Spotkanie trwa {długość sesji}.”
- `{adres}`: ulica i miasto Gabinetu 1, na przykład „ul. Fryderyka Chopina 12/3, Lublin”.
- `{gabinet 1 przy}`: ulica Gabinetu 1 w formie po „przy”, na przykład „ul. Fryderyka Chopina 12/3”.
- `{gabinet 2 nazwa}`: nazwa Gabinetu 2, na przykład „Równowaga”.
- `{gabinet 2 przy}`: ulica Gabinetu 2 w formie po „przy”, na przykład „ul. Koncertowej 32c”.
- `{e-mail}`: adres e-mail. Strona zamienia go w link do poczty. Nie wklejaj go w link ręcznie.
- `{usługa e-mail}`: nazwa usługi, która wysyła wiadomości z formularza. Działa tylko w wersji Polityki „Z formularzem”. Nazwę wpisuje programista w kodzie.

Edytor nie pozwoli opublikować tekstu z innym znacznikiem albo ze znacznikiem w złym miejscu. Wtedy pokaże, które pole trzeba poprawić.

## Listy: dodawanie, przesuwanie i usuwanie

Listy to opinie, kwestionariusze, pytania FAQ, obszary pomocy i wykształcenie. Każdą pozycję można:

- **dodać**: przyciskiem dodawania na dole listy,
- **przesunąć**: złapać ją za uchwyt i przeciągnąć w nowe miejsce. Strona pokaże pozycje w tej samej kolejności,
- **usunąć**: w menu pozycji wybrać usunięcie.

Liczniki, na przykład „10 z 10”, i filtry tematów strona liczy sama.

## Pokazywanie i ukrywanie części strony

Sekcje strony głównej i niektóre strony można wyłączyć i włączyć z powrotem. Teksty zostają w edytorze. Jak każda zmiana, przełącznik działa po **Opublikuj** i **Opublikuj zmiany na stronie**.

| Przełącznik | Gdzie jest | Co znika po wyłączeniu |
|---|---|---|
| **Cytat na stronie** | Cytat | cytat na stronie głównej |
| **O mnie na stronie** | O mnie | sekcja O mnie i razem z nią Liczby, pozycja w menu |
| **Jak pomagam na stronie** | Jak pomagam | sekcja i pozycja w menu |
| **Diagnoza ADHD na stronie** | Diagnoza ADHD | sekcja, pozycja w menu i ta usługa w danych dla wyszukiwarek |
| **Opinie na stronie** | Opinie – nagłówek | sekcja Opinie i pozycja w menu |
| **FAQ na stronie** | FAQ – nagłówek | sekcja FAQ i pozycja w menu |
| **Terminy na stronie** | Terminy | cała sekcja Terminy razem z kalendarzem rezerwacji |
| **Dla pacjenta na stronie** | Dla pacjenta | strona Dla pacjenta, jej pozycja w menu i link w stopce |
| **Artykuły na stronie** | Artykuły – strona | strona Artykuły, wszystkie artykuły, linki w menu i w stopce, najnowsze artykuły na stronie głównej |
| **Najnowsze artykuły na stronie głównej** | Artykuły – strona, obok pola **Nagłówek na stronie głównej** | tylko najnowsze artykuły na stronie głównej; strona Artykuły zostaje |

Co dzieje się poza tym:

- **Menu i stopka** nie pokazują ukrytych części.
- **Przyciski „Umów wizytę”** przy wyłączonych Terminach prowadzą do sekcji Kontakt, a na stronie regulaminu link powrotny prowadzi do kontaktu.
- **Linki w tekstach** do ukrytej części stają się zwykłym tekstem. Słowa zostają. Po włączeniu części linki wracają.
- **Adres ukrytej strony** (Dla pacjenta, Artykuły, artykuł) pokazuje stronę 404.

Powitanie, Kontakt, Polityka prywatności i Strona 404 są zawsze na stronie.

### Formularz kontaktowy

Przełącznik **Formularz kontaktowy na stronie** jest w dokumencie **Kontakt** i na początku jest wyłączony. Włącz go dopiero, gdy programista potwierdzi, że domena i klucze są podłączone. Do tego czasu strona pokazuje kartę „Zadzwoń lub napisz”, także przy włączonym przełączniku.

Wiadomości z formularza przychodzą na adres z pola **E-mail** w **Dane kontaktowe**. Po każdej zmianie tego adresu nowy trzeba ponownie potwierdzić: poproś programistę o dodanie go w Cloudflare i kliknij link w e-mailu, który przyjdzie. Do tego czasu wysyłanie z formularza się nie uda.

## Artykuły

Artykuły i tematy artykułów to dwie listy w edytorze. Dokument **Artykuły – strona** zawiera nagłówek i wstęp strony z artykułami, zakończenie, nagłówek sekcji na stronie głównej oraz tytuł i opis dla wyszukiwarek.

### Dodawanie artykułu

Na liście **Artykuły** wybierz **+ Nowy artykuł**. Wszystkie pola są wymagane. Bez któregokolwiek edytor nie opublikuje artykułu:

- **Tytuł**: nagłówek artykułu.
- **Adres strony**: część adresu po `/artykuly/`. Edytor tworzy go z tytułu, przyciskiem **Utwórz z tytułu**. Dwa artykuły nie mogą mieć tego samego adresu.
- **Data**: pokazuje się przy artykule i ustala kolejność na liście, od najnowszego. Data nie jest terminarzem: artykuł pojawia się na stronie po kliknięciu **Opublikuj zmiany na stronie**, a nie w dniu podanym w dacie.
- **Tematy**: co najmniej jeden. Artykuł może mieć kilka tematów. Temat wybiera się z listy **Tematy artykułów**, więc nowy temat najpierw dodaj i opublikuj tam.
- **Okładka** i **Opis okładki**: patrz niżej.
- **Wstęp**: 2–3 zdania. Pokazują się na liście artykułów i w wynikach wyszukiwania.
- **Treść**: tekst artykułu.

**Uwaga: adres.** Po publikacji lepiej go nie zmieniać. Stare linki do artykułu przestaną działać. Edytor tylko ostrzega przed zmianą; nie blokuje jej.

Po kliknięciu **Opublikuj** kliknij jeszcze **Opublikuj zmiany na stronie**, tak jak przy każdej zmianie. Artykuł jest na stronie po około 5–6 minutach.

### Okładka i jej opis

- **Okładka**: zdjęcie w formacie JPG lub PNG (strona przyjmuje też WebP), najlepiej poziome. Strona sama przycina je od środka i zmniejsza.
- **Opis okładki**: jedno zdanie o tym, co widać na zdjęciu. Czytniki ekranu odczytują go osobom, które nie widzą zdjęcia. Jest wymagany.

Aby zamienić okładkę, wybierz **Zamień** przy zdjęciu i wskaż nowy plik. Przycisk **Usuń** usuwa zdjęcie, a bez okładki artykułu nie da się opublikować.

Cztery przykładowe artykuły mają zastępcze okładki, proste kształty w kolorach strony. Zamień je na własne zdjęcia, a przykładowe teksty przeczytaj i zastąp własnymi.

### Treść: śródtytuły, listy i linki

W polu **Treść** można użyć:

- **Akapit**: zwykły tekst.
- **Śródtytuł**: nagłówek. Jest tylko jeden poziom śródtytułu.
- **Pogrubienie** i **Link**, tak jak w innych tekstach (adres wpisuje się pełny, na przykład `https://…`).
- **Lista** (punktowana) i **Lista numerowana**: każda pozycja listy to osobny wiersz.

Znaczniki w nawiasach klamrowych, na przykład `{od roku}`, działają również w treści artykułu.

### Tematy artykułów

Tematy są przyciskami filtrów na stronie Artykuły, w kolejności z listy **Tematy artykułów**.

- **Dodaj temat**: nowy temat trafia na koniec listy. Dwa tematy nie mogą mieć tej samej nazwy.
- **Zmiana nazwy**: kliknij nazwę tematu i wpisz nową. Zmiana pojawia się przy każdym artykule z tym tematem po następnym wdrożeniu.
- **Kolejność**: przeciągnij temat za uchwyt ⋮⋮. Kolejność na liście to kolejność przycisków.
- **Usuwanie**: temat, którego używa artykuł, nie da się usunąć. Najpierw zdejmij go z każdego artykułu, który go ma, a potem usuń temat.

Temat, którego żaden opublikowany artykuł nie używa, nie ma przycisku na stronie. Pojawi się dopiero wtedy, gdy opublikujesz artykuł z tym tematem.

### Cofnięcie publikacji i usuwanie

- **Cofnij publikację** (menu przy przycisku Opublikuj): artykuł znika ze strony po kliknięciu **Opublikuj zmiany na stronie**. Wersja robocza zostaje w edytorze, więc można ją później opublikować ponownie.
- **Usuń**: artykuł znika ze strony po kliknięciu **Opublikuj zmiany na stronie**. Jeśli usuniesz artykuł omyłkowo, napisz do programisty, zanim zrobisz kolejną zmianę.

### Kiedy sekcja Artykuły znika

Dopóki żaden artykuł nie jest opublikowany, sekcja Artykuły nie jest na stronie. Nie ma linku Artykuły w menu i w stopce, nie ma sekcji na stronie głównej, a adres `/artykuly` pokazuje stronę błędu 404. Gdy opublikujesz pierwszy artykuł, sekcja wraca. Artykuły można też ukryć przełącznikiem, patrz [Pokazywanie i ukrywanie części strony](#pokazywanie-i-ukrywanie-części-strony).

## Pliki PDF

Kwestionariusze i karty punktacji to pliki PDF. Aby zastąpić plik:

1. otwórz kwestionariusz (w Kwestionariusze) albo dokument **Kwestionariusze** dla kart punktacji,
2. w polu pliku wybierz nowy plik. Edytor przyjmuje tylko PDF, do 25 MB,
3. opublikuj.

Nowy kwestionariusz musi mieć swój plik PDF, bo bez niego nie da się go opublikować.

## Kalendarz rezerwacji i regulamin

Na stronie może działać kalendarz z wolnymi godzinami konsultacji online. Klient wybiera godzinę na stronie, a rezerwuje i płaci w serwisie Cal.com. Dopóki kalendarz jest wyłączony, w sekcji Terminy jest karta z kontaktem.

Godzinami nie zarządza się w edytorze, tylko w Cal.com i Kalendarzu Google.

### Gdzie co jest

- **Kalendarz rezerwacji**: przełącznik **Kalendarz na stronie**, pole **Link do rezerwacji** (link skopiowany z Cal.com, w jednej z dwóch postaci: `https://cal.com/nazwa-uzytkownika` – link do profilu, zalecany, albo `https://cal.com/nazwa-uzytkownika/nazwa-konsultacji` – link jednej konsultacji) i **Polityka prywatności – część o rezerwacji**. Ta część jest dopisywana na końcu polityki prywatności, gdy kalendarz jest włączony.
- **Regulamin**: przełącznik **Regulamin na stronie**, **Tytuł**, **Tytuł dla wyszukiwarek** i **Treść**. Gdy regulamin jest włączony, ma własną stronę, a w stopce jest do niej link.
- **Dane kontaktowe**, pole **Dane firmy**: **Nazwa firmy**, **Adres**, **NIP** i **REGON** (REGON nie jest wymagany). Gdy są uzupełnione, pokazują się w stopce i na stronie regulaminu.

Teksty w sekcji Terminy zostają w dokumencie **Terminy**.

**Regulamin i część o rezerwacji to szkice.** Nie włączaj ich, dopóki nie zaakceptuje ich prawnik.

### Kolejność włączania

Po każdym z pierwszych trzech kroków kliknij **Opublikuj**, bo edytor sprawdza przełączniki według tego, co jest już opublikowane.

1. **Dane kontaktowe › Dane firmy**: uzupełnij nazwę, adres i NIP.
2. **Regulamin**: włącz **Regulamin na stronie**.
3. **Kalendarz rezerwacji**: wklej **Link do rezerwacji**. Zalecany jest link do profilu, dzięki czemu na stronie są wszystkie publiczne konsultacje z Cal.com.
4. **Kalendarz rezerwacji**: włącz **Kalendarz na stronie** i kliknij **Opublikuj**.
5. Popraw teksty z listy poniżej i opublikuj je.
6. Otwórz **Opublikuj zmiany na stronie** i kliknij przycisk.

Przełączniki działają na stronie dopiero po **Opublikuj zmiany na stronie**, tak jak każda zmiana.

### Konsultacje z Cal.com

Gdy link jest do profilu, na stronie w sekcji Terminy pojawiają się wszystkie publiczne konsultacje z Cal.com, w kolejności, jaką podaje Cal.com. Klient wybiera rodzaj konsultacji nad kalendarzem; pierwsza jest wybrana od razu. Pod wybraną widać jej opis.

- **Nazwy, czas trwania, ceny i opisy** konsultacji edytujesz w Cal.com, nie w edytorze. Ceny wpisuj w złotych. Pojawiają się na stronie po **Opublikuj zmiany na stronie**.
- **Ukryta konsultacja** w Cal.com znika ze strony po następnej publikacji. Konsultacja niepubliczna nie pojawia się w ogóle.
- **Cena 0 zł** pokazuje się na przycisku jako „bezpłatnie”.
- **Opisy** pochodzą z Cal.com i nie są sprawdzane przed publikacją. Literówki poprawiaj w Cal.com, a potem opublikuj ponownie.
- **Zmiana nazwy** konsultacji w Cal.com: przycisk na stronie prowadzi do starego linku, aż do następnej publikacji.
- **Ustaw prawdziwe ceny** w Cal.com, zanim włączysz kalendarz.
- **Czas sesji w tekście sekcji.** **Terminy**, pole **Opis**, mówi dziś „Sesja online trwa 50 minut”. Gdy konsultacje trwają różnie długo, popraw to zdanie w edytorze.

**Gdy publikacja się nie uda.** Przy włączonym kalendarzu każda publikacja pobiera z Cal.com listę konsultacji. Jeśli jej nie dostanie, publikacja zatrzymuje się, a strona zostaje taka, jak była. Przebieg Deploy na GitHubie kończy się wtedy błędem.

- **Błąd zdarzył się raz**, na przykład gdy Cal.com chwilowo nie odpowiadał: spróbuj opublikować zmiany ponownie później.
- **Błąd powtarza się przy każdej publikacji**, także po zmianie samego tekstu: ponowna próba nie pomoże, trzeba najpierw coś poprawić. Powód jest w zapisie przebiegu Deploy, w wierszu, który zaczyna się od „content: Could not read the consultation types from Cal.com”. Najczęstsze przyczyny:
  - **Zmieniona nazwa użytkownika w Cal.com.** Wklej w **Link do rezerwacji** link z nową nazwą i kliknij **Opublikuj**.
  - **Konsultacja bez nazwy.** Nadaj jej nazwę w Cal.com.
  - **Cena w innej walucie niż złote.** Ustaw w Cal.com cenę w złotych.

Po poprawce kliknij ponownie **Opublikuj zmiany na stronie**. Jeśli nie wiesz, czy publikacja się udała, albo nie znajdziesz powodu błędu, zapytaj programisty.

### Teksty do poprawienia przy włączaniu

Dziś te teksty zapraszają do pytania o termin telefonicznie lub e-mailem. Popraw je przed tym samym naciśnięciem **Opublikuj zmiany na stronie**:

- [ ] **Terminy**, pole **Opis**
- [ ] **Terminy**, pole **Wskazówka**
- [ ] **Pytania FAQ**, odpowiedź na pytanie „Jak umówić wizytę?”

### Wyłączanie

Idź w odwrotnej kolejności: najpierw wyłącz **Kalendarz na stronie** i kliknij **Opublikuj**, potem, jeśli regulamin też ma zniknąć, wyłącz **Regulamin na stronie**. Przywróć trzy teksty z listy powyżej i kliknij **Opublikuj zmiany na stronie**.

### Komunikaty edytora

- „Regulamin można włączyć dopiero po uzupełnieniu danych firmy (Dane kontaktowe › Dane firmy: nazwa, adres, NIP).” Uzupełnij i opublikuj Dane firmy.
- „Kalendarz można włączyć dopiero, gdy regulamin jest włączony (Regulamin › Regulamin na stronie).” Włącz i opublikuj regulamin.
- „Kalendarz można włączyć dopiero po wklejeniu linku do rezerwacji z Cal.com.” Wklej link.
- „Link do rezerwacji musi mieć postać https://cal.com/nazwa-uzytkownika (profil) albo https://cal.com/nazwa-uzytkownika/nazwa-konsultacji, bez niczego po nazwie.” Usuń z linku wszystko po nazwie użytkownika albo nazwie konsultacji, na przykład znak `?` i to, co po nim.
- „Regulaminu nie można wyłączyć, dopóki kalendarz jest włączony. Najpierw wyłącz kalendarz.”
- „Danych firmy nie można usunąć, dopóki regulamin jest włączony.”

### Odwołanie wizyty i zwroty

Zasady odwołania i zwrotu są w trzech miejscach: w treści regulaminu, w ustawieniach Cal.com i w ustawieniach Stripe. Zmieniaj je zawsze razem. Po zmianie treści regulaminu przez Ciebie nic nie zmienia się samo w Cal.com ani w Stripe.

## Tekst prawny

Polityka prywatności to tekst prawny. Zmieniaj ją ostrożnie. Jeśli nie jesteś pewna, czy zmiana jest poprawna, zapytaj programisty przed publikacją. Nikt inny nie sprawdza jej treści przed publikacją.

Regulamin i część polityki o rezerwacji to także teksty prawne. Zanim je włączysz albo zmienisz, przeczytaj sekcję [Kalendarz rezerwacji i regulamin](#kalendarz-rezerwacji-i-regulamin).

## Co pozostaje stałe

Menu i stopkę (poza ukrywaniem części strony przełącznikami), nazwy przycisków, etykiety formularza i komunikaty formularza zmienia programista w kodzie. Zdjęć na stronach też nie wymienia się w edytorze; wyjątkiem są okładki artykułów. Można zmienić tylko opis zdjęcia dla osób niewidzących.

Jeśli chcesz zmienić coś z tej listy, napisz do programisty.

## Historia zmian

Każdy dokument ma historię zmian. Można z niej przywrócić wcześniejszą wersję, jeśli coś poszło nie tak. Po przywróceniu opublikuj ponownie i kliknij **Opublikuj zmiany na stronie**.
