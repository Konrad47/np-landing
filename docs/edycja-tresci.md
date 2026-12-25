# Jak zmieniać treści na stronie

Teksty strony zmienia Pani w edytorze Sanity, pod adresem, który dostała od programisty (w formie `nazwa.sanity.studio`). Zaloguj się tym samym kontem, którym przyjęła Pani zaproszenie.

## Jak to działa

Zmiana trafia na stronę w dwóch krokach:

1. W sekcji albo artykule kliknij **Opublikuj**. To zapisuje zmianę, ale jeszcze nie wysyła jej na stronę. Można tak opublikować kilka sekcji i artykułów po kolei.
2. Gdy skończysz, otwórz pierwszą pozycję na liście, **Opublikuj zmiany na stronie**, i kliknij przycisk o tej samej nazwie. Wszystkie opublikowane zmiany trafiają na stronę razem, po około 5–6 minutach.

Na tej samej stronie widać, kiedy ostatnio wysłano zmiany, co opublikowano od tego czasu i które dokumenty mają jeszcze nieopublikowaną wersję roboczą. Wersja robocza nie trafia na stronę, dopóki jej nie opublikujesz.

Jeśli po 10 minutach od kliknięcia przycisku zmiany nie widać, napisz do programisty.

## Kolejność dokumentów

Na liście **Treści** pierwsza pozycja to **Opublikuj zmiany na stronie** (patrz wyżej). Pod kreską jest **Strona główna – sekcje**. W niej sekcje strony głównej są ułożone tak, jak na stronie, od góry do dołu: Powitanie, Cytat, O mnie, Liczby, Jak pomagam, Diagnoza ADHD, Opinie (nagłówek), FAQ (nagłówek), Terminy, Kontakt. Pod nią są strony: Dla pacjenta, Artykuły – strona, Polityka prywatności, Strona 404, po kresce Artykuły i Tematy artykułów, a po drugiej kresce Dane kontaktowe, Opinie, Kwestionariusze, Pytania FAQ i Ustawienia SEO.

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

Dopóki żaden artykuł nie jest opublikowany, sekcja Artykuły nie jest na stronie. Nie ma linku Artykuły w menu i w stopce, nie ma sekcji na stronie głównej, a adres `/artykuly` pokazuje stronę błędu 404. Gdy opublikujesz pierwszy artykuł, sekcja wraca.

## Pliki PDF

Kwestionariusze i karty punktacji to pliki PDF. Aby zastąpić plik:

1. otwórz kwestionariusz (w Kwestionariusze) albo dokument **Kwestionariusze** dla kart punktacji,
2. w polu pliku wybierz nowy plik. Edytor przyjmuje tylko PDF, do 25 MB,
3. opublikuj.

Nowy kwestionariusz musi mieć swój plik PDF, bo bez niego nie da się go opublikować.

## Tekst prawny

Polityka prywatności to tekst prawny. Zmieniaj ją ostrożnie. Jeśli nie jesteś pewna, czy zmiana jest poprawna, zapytaj programisty przed publikacją. Nikt inny nie sprawdza jej treści przed publikacją.

## Co pozostaje stałe

Menu, stopka (także link Artykuły), nazwy przycisków, etykiety formularza i komunikaty formularza zmienia programista w kodzie. Zdjęć na stronach też nie wymienia się w edytorze; wyjątkiem są okładki artykułów. Można zmienić tylko opis zdjęcia dla osób niewidzących.

Jeśli chcesz zmienić coś z tej listy, napisz do programisty.

## Historia zmian

Każdy dokument ma historię zmian. Można z niej przywrócić wcześniejszą wersję, jeśli coś poszło nie tak. Po przywróceniu opublikuj ponownie i kliknij **Opublikuj zmiany na stronie**.
