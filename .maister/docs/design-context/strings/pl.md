# Strings — Polish (the only locale)

The site has no i18n framework. Its editable texts are Sanity documents; the committed copy of today's
content is `assets/content/seed.ndjson`, which the build reads through `scripts/content.ts` into
`src/content/content.generated.json` (`source: snapshot`). Tokens such as `{od roku}` are filled at
build time (values below). `<em>` marks the accent words that headings show in italic, in `--rose`
inside h2. Fixed interface strings are written in the components; their file is named beside them.

## Navigation (`src/content/navigation.ts`)

- Menu (home page header): O mnie (`#o-mnie`) · Jak pomagam (`#wsparcie`) · Diagnoza ADHD (`#adhd`) · Opinie (`#opinie`) · Dla pacjenta (`/dla-pacjenta`) · Artykuły (`/artykuly`, only while an article is published) · FAQ (`#faq`)
- Kontakt (`#kontakt` on the home page, `/#kontakt` elsewhere) · Polityka prywatności (`/prywatnosc`)
- Menu button label: Menu główne · nav label: Główne · skip link: Przejdź do treści (`page.tsx`)
- Footer: Wróć na górę · Instagram link text `@psychologowanko`, label `Instagram @psychologowanko`
- Back links on sub-pages: "Strona główna" (patient, articles list), "Artykuły" (article page band), "Wszystkie artykuły" (end of an article)

## Token values (Dane kontaktowe)

| Token | Value |
|---|---|
| `{od roku}` | 2022 |
| `{długość sesji}` | 50 minut |
| `{adres}` | ul. Fryderyka Chopina 12/3, Lublin |
| `{gabinet 1 przy}` | ul. Fryderyka Chopina 12/3 |
| `{gabinet 2 nazwa}` | Równowaga |
| `{gabinet 2 przy}` | ul. Koncertowej 32c |
| `{e-mail}` | natalia.pisarek.psycholog@gmail.com |

Phone `+48 731 003 886`; Instagram `@psychologowanko`; addresses "ul. Fryderyka Chopina 12/3, Lublin" and "Równowaga, ul. Koncertowa 32c, Lublin".

## Home page

**Powitanie (hero)** — eyebrow: Online i w Lublinie · h1: W drodze <em>do siebie</em> · subtitle: Psychoterapia i wsparcie psychologiczne · button: Umów wizytę (`hero.tsx`) · scroll button label: Przewiń do wprowadzenia

**Cytat (intro)** — „W drodze do siebie” powstało z potrzeby stworzenia <em>bezpiecznej przestrzeni</em> w świecie pełnym pośpiechu, presji i nieustannego chaosu. Możesz tu na chwilę się zatrzymać i wrócić do siebie. · signature: Natalia Pisarek · role: Psycholożka, psychoterapeutka CBT w trakcie szkolenia

**O mnie** — eyebrow: O mnie · h2: Cześć, mam na imię <em>Natalia</em>
- Od 2022 roku jestem psycholożką. Obecnie szkolę się w psychoterapii poznawczo-behawioralnej (CBT). Pracuję głównie online, a w Lublinie przyjmuję też w dwóch gabinetach.
- Szczególnie bliska jest mi praca z osobami po rozstaniu. Czasem po zakończeniu relacji trudno przypomnieć sobie, co lubisz, czego potrzebujesz i jak chcesz spędzać czas. Możemy przyjrzeć się temu razem.
- Łączę narzędzia CBT z uważnością na ciało i emocje. Szanuję Twoje tempo i to, ile chcesz o sobie opowiedzieć.
- Fold "Wykształcenie i doświadczenie" (closed at start), list:
  - Ukończyłam jednolite studia magisterskie z psychologii na Katolickim Uniwersytecie Lubelskim. Podczas studiów zajmowałam się psychologią kliniczną i psychologią osobowości.
  - Jestem w trakcie czteroletniego szkolenia w Akademii Psychoterapii InterEgo. Należę do Polskiego Towarzystwa Terapii Poznawczej i Behawioralnej.
  - Uczestniczyłam w Studium Polskiego Towarzystwa Dialogu Motywującego. Jestem też certyfikowaną doradczynią zawodową i asystentką terapii uzależnień.
  - Regularnie korzystam z superwizji. Sama przeszłam dwuletnią terapię.
- Photo alt: Natalia Pisarek, psycholożka w Lublinie

**Liczby** (`aria-label` Moje doświadczenie) — "ponad 3000" / sesji psychoterapii i poradnictwa · "ponad 1000" / godzin szkoleń · "od 2022 r." / w zawodzie psychologa

**Jak pomagam** — eyebrow: Psychoterapia CBT · h2: W czym mogę Cię <em>wesprzeć?</em> · intro: Możesz przyjść z konkretnym pytaniem albo po prostu z poczuciem, że ostatnio jest Ci trudno. Na pierwszej konsultacji wspólnie ustalimy, od czego zacząć.
- Rozstanie, strata i żałoba — Po stracie bliskiej osoby zmieniają się też codzienne rytuały i plany. Podczas spotkań jest miejsce na żal, złość, tęsknotę i szukanie własnego sposobu na życie po zmianie.
- ADHD i spektrum autyzmu — Jeśli codzienne obowiązki lub kontakty z innymi Cię przeciążają, przyjrzymy się tym sytuacjom. Poszukamy sposobów na odpoczynek, organizację dnia i komunikowanie potrzeb. Link: Więcej o diagnozie ADHD (`#adhd`)
- Lęk, napięcie i obniżony nastrój — Pomagam osobom doświadczającym lęku, przewlekłego napięcia i depresji. Wspólnie sprawdzimy, jak myśli, emocje i zachowania wpływają na siebie w trudnych chwilach.
- Przemoc w relacjach i trauma — Wspieram w odzyskiwaniu poczucia bezpieczeństwa, stawianiu granic i odbudowywaniu zaufania do siebie. To Ty decydujesz, kiedy chcesz wracać do konkretnych wspomnień.
- Photo alt: Latarnia morska wśród fal o świcie

**Diagnoza ADHD** — eyebrow: Diagnostyka psychologiczna · h2: Diagnoza ADHD <em>u dorosłych</em> · price: Pakiet 5 spotkań z diagnozą **1000 zł** · link: Zapytaj o diagnozę (`adhd.tsx`)
- Trudno Ci skupić się na rozmowie, pamiętać o terminach albo dokończyć rozpoczęte zadania? Takie trudności mogą mieć różne przyczyny. Diagnoza pomaga sprawdzić, czy wiążą się z ADHD.
- W diagnozie osób dorosłych korzystam z wywiadu **DIVA-5**. Rozmawiamy o tym, jak wygląda Twoje życie teraz i czy podobne trudności pojawiały się już w dzieciństwie.
- Stosuję też testy, które pomagają odróżnić ADHD od innych zaburzeń. Uzupełniam badanie o Inwentarz Osobowości **NEO-PI-R**, żeby lepiej poznać Twoje cechy osobowości.

**Opinie** — h2: Opinie <em>pacjentów</em> · stars label: 5 na 5 gwiazdek · buttons: Poprzednia opinia / Następna opinia · link: Wszystkie opinie na ZnanyLekarz (`reviews.tsx`). Reviews in order, date shown as "3 grudnia 2025":
1. „Spotkania z Panią Natalią okazały się dla mnie niezwykle wspierające — jej profesjonalizm i ciepło sprawiały, że każda sesja była bezpieczną przestrzenią do ważnych rozmów i zmian.” — 3 grudnia 2025
2. „Przez cały proces diagnostyczny czułam się bardzo dobrze zaopiekowana.” — 4 września 2026
3. „Przez te dwa lata bardzo dużo się o sobie nauczyłam i miałam okazję spojrzeć na wiele sytuacji z innej perspektywy.” — 20 czerwca 2026
4. „Od Pani Natalii bije ciepło, każde spotkanie to bezpieczna przestrzeń, gdzie nic nie zostaje zlekceważone.” — 15 maja 2023
5. „Pomogła mi w zrozumieniu i opisywaniu swoich emocji, co wcześniej było dla mnie dużą trudnością.” — 25 września 2025
6. „Na każdym etapie leczenia czułam ogromne wsparcie i zaangażowanie.” — 24 marca 2026
7. „Z całego serca polecam Panią Natalię jako psychoterapeutkę :)” — 8 października 2026
8. „Czuję się zrozumiany i wysłuchany!” — 26 września 2023
9. „Jestem zadowolona ze świetnego podejścia do pacjenta, profesjonalizmu i zaangażowania!” — 10 stycznia 2023
10. „Bardzo miła i empatyczna Pani psycholog.” — 28 maja 2026
11. „Pomogła mi zrozumieć samego siebie i w sposób jaki myślę.” — 3 lipca 2023
12. „Ma pełne predyspozycje do tego aby pomagać ludziom.” — 25 lutego 2026
13. „Na sesjach czułam się wysłuchana, otrzymałam dużo empatii i zrozumienia.” — 14 czerwca 2023
14. „[…] bardzo cieszę się, że natrafiłam na Panią Natalię […]” — 1 lutego 2023
15. „Serdecznie polecam osobom w takiej samej lub podobnej sytuacji, wymagających profesjonalnego wsparcia i empatii.” — 12 sierpnia 2026

**Najnowsze artykuły (teaser)** — eyebrow: Artykuły (`latest-articles.tsx`) · h2: Najnowsze <em>teksty</em> · button: Wszystkie artykuły · card link: Czytaj (label "Czytaj: <title>")

**FAQ** — eyebrow: FAQ · h2: Przed pierwszym <em>spotkaniem</em>
- Jak umówić wizytę? — Żeby umówić się na sesję online, [zobacz, jak zapytać o wolny termin](#terminy). Spotkanie trwa 50 minut. Jeśli wolisz wizytę w gabinecie lub chcesz porozmawiać o diagnozie ADHD, [napisz do mnie](#kontakt). Termin potwierdzę osobiście.
- Co przygotować na pierwszą konsultację? — Możesz zapisać pytania lub kilka sytuacji, o których chcesz opowiedzieć. Jeśli trudno Ci ubrać to w słowa, zaczniemy od rozmowy o tym, jak wygląda Twój dzień.
- Jak wygląda psychoterapia online? — Rozmawiamy przez połączenie wideo. Przyda Ci się stabilny internet, kamera, mikrofon i spokojne miejsce, w którym możesz swobodnie mówić. Sposób połączenia ustalimy przed spotkaniem.
- Gdzie w Lublinie odbywają się spotkania? — Przyjmuję przy ul. Fryderyka Chopina 12/3 oraz w gabinecie Równowaga przy ul. Koncertowej 32c w Lublinie. Jeśli zależy Ci na wizycie stacjonarnej, wspomnij o tym podczas ustalania terminu.
- Na czym polega terapia CBT? — W terapii poznawczo-behawioralnej przyglądamy się konkretnym sytuacjom i temu, jak je interpretujesz, co czujesz i jak reagujesz. Wspólnie ustalamy cele i sprawdzamy, jakie zmiany pomagają Ci w codziennym życiu.

**Terminy** — eyebrow: Terminy · h2: Umów <em>spotkanie</em>
- Sesja online trwa **50 minut**. Zadzwoń lub napisz do mnie, a wspólnie wybierzemy dogodny termin. Potwierdzę go osobiście i podam, jak się połączyć.
- Jeśli wolisz spotkać się w Lublinie, powiedz mi o tym od razu.
- Card: O najbliższe wolne terminy zapytaj [telefonicznie lub e-mailem](#kontakt).

**Kontakt** — eyebrow: Kontakt · h2: Dobrze, że <em>jesteś!</em> · intro: Możesz zadać pytanie albo umówić wizytę online lub w gabinecie. Wystarczy kilka słów.
- Card (form off): h3 Zadzwoń lub napisz · labels Telefon / E-mail · note: Dla swojej prywatności pomiń informacje o zdrowiu i przebiegu leczenia. · link: Jak przetwarzam dane?
- Form (form on, `contact-form.tsx`): Imię · Adres e-mail · Wiadomość (opcjonalnie), placeholder "Np. Kiedy jest najbliższy wolny termin online?" · button Wyślij wiadomość / Wysyłanie… · noscript: Do wysłania formularza potrzebny jest JavaScript. Możesz też zadzwonić lub napisać do mnie e-mail.
- Form status: Dziękuję za wiadomość. Odpowiem na podany adres e-mail. · Sprawdź zaznaczone pola i spróbuj ponownie. · Nie udało się sprawdzić zabezpieczenia przed spamem. Spróbuj ponownie albo skontaktuj się ze mną telefonicznie (+48 731 003 886) lub e-mailem (natalia.pisarek.psycholog@gmail.com). · Nie udało się potwierdzić wysyłki. Skontaktuj się ze mną telefonicznie (…) lub e-mailem (…).
- Field errors (`schema.ts`): Wpisz imię. · Wpisz imię w jednym wierszu. · Imię może mieć najwyżej 60 znaków. · Sprawdź adres e-mail. · Wiadomość może mieć najwyżej 700 znaków.

## Dla pacjenta (`/dla-pacjenta`)

h1: Dla <em>pacjenta</em> · intro: Wybierz kwestionariusz, odpowiedz na pytania i sprawdź, jak obliczyć wynik. · h2: Kwestionariusze <em>i skale</em>
- Kwestionariusze pomagają w badaniu przesiewowym lub ocenie nasilenia objawów. **Wynik nie jest diagnozą i nie zastępuje rozmowy ze specjalistą zdrowia psychicznego.**
- **OCI, PGSI, MDQ, LSAS i PHQ-9** możesz wypełnić w czytniku PDF lub wydrukować. Wynik obliczysz samodzielnie według instrukcji. ITQ i DUDIT też zawierają pytania. Przy pozostałych skalach otwórz pytania u źródła. Strona nie zbiera Twoich odpowiedzi.
- Button: Pobierz same karty punktacji (PDF) · filters: Wszystkie · ADHD i autyzm · Nastrój i emocje · Lęk i stres · Substancje i hazard · count: Widoczne skale — 10 z 10 · end: Chcesz omówić swój wynik lub dowiedzieć się, jak przebiega diagnoza? Zapraszam na konsultację. · button: Umów wizytę

Scales (short name — title — topic — scope — PDF content — extra links):
1. ASRS v1.1 — ADHD u dorosłych — ADHD i autyzm — 18 pytań · ostatnie 6 miesięcy — Karta odpowiedzi i punktacja — "Otwórz 18 pytań (PDF)". Opis: Odpowiedz na pytania z części A i B. Do wyniku przesiewowego wlicz tylko pierwsze sześć odpowiedzi. Pozostałe warto omówić na konsultacji. Autorzy: WHO, L. Adler, R.C. Kessler, T. Spencer i zespół
2. AQ — Cechy spektrum autyzmu — ADHD i autyzm — 50 stwierdzeń · osoby dorosłe — Karta odpowiedzi i punktacja — "Otwórz 50 stwierdzeń (PDF)". Opis: Przeczytaj przykłady, a potem zaznacz, na ile zgadzasz się z każdym z 50 stwierdzeń. Przykładów nie wliczaj do wyniku. Autorzy: S. Baron-Cohen, S. Wheelwright, R. Skinner, J. Martin i E. Clubley
3. PHQ-9 — Objawy depresji — Nastrój i emocje — 9 pytań · ostatnie 2 tygodnie — Pytania i punktacja. Opis: Oceń nastrój, sen i energię. Jeśli pojawiają się myśli o śmierci lub zrobieniu sobie krzywdy, pilnie poszukaj pomocy niezależnie od wyniku. Autorzy: R.L. Spitzer, J.B.W. Williams, K. Kroenke i wsp.
4. MDQ — Zmiany nastroju i energii — Nastrój i emocje — 13 objawów i 4 pytania dodatkowe · całe życie — Pytania i punktacja. Opis: Zaznacz, jakie zmiany nastroju i energii zauważasz u siebie. Sprawdź, czy występowały w tym samym czasie i jak wpływały na Twoje życie. Autorzy: R.M.A. Hirschfeld i wsp.
5. ITQ — Reakcje po traumie — Lęk i stres — Opis wydarzenia i 18 ocen · dwie części — Pytania i punktacja. Opis: Formularz zawiera pytania o trudne doświadczenie, emocje i relacje. Jeśli poczujesz zbyt duże napięcie, przerwij i poszukaj wsparcia. Autorzy: M. Cloitre i wsp.
6. OCI — Natrętne myśli i czynności — Lęk i stres — 42 stwierdzenia · ostatni miesiąc — Pytania i punktacja. Opis: Oceń, jak bardzo poszczególne myśli i czynności przeszkadzały Ci w ostatnim miesiącu. Na końcu znajdziesz klucz do siedmiu podskal. Autorzy: E.B. Foa, M.J. Kozak, P.M. Salkovskis, M.E. Coles i N. Amir
7. BSL-23 — Nasilenie objawów borderline — Nastrój i emocje — 23 pozycje · ostatni tydzień — Karta odpowiedzi i punktacja — "Pytania w wersji żeńskiej (PDF)", "Pytania w wersji męskiej (PDF)". Opis: Oblicz średnią i sprawdź nasilenie trudności. Skala zawiera pytania o samouszkodzenia. Wybierz odpowiadającą Ci formę językową. Autorzy: M. Bohus i wsp.
8. LSAS — Lęk społeczny — Lęk i stres — 24 sytuacje · ostatni tydzień — Pytania i punktacja. Opis: Przy każdej sytuacji oceń osobno lęk i unikanie. Na ostatniej stronie znajdziesz miejsce na obie sumy oraz wynik łączny. Autorzy: M.R. Liebowitz
9. DUDIT — Używanie substancji — Substancje i hazard — 11 pytań · bez alkoholu — Pytania i punktacja. Opis: Na pierwszej stronie znajdziesz pytania, na drugiej wykaz substancji, a na trzeciej instrukcję obliczania wyniku. Autorzy: A.H. Berman, H. Bergman, T. Palmstierna i F. Schlyter
10. PGSI — Hazard i jego konsekwencje — Substancje i hazard — 9 pytań · ostatnie 12 miesięcy — Pytania i punktacja. Opis: Zaznacz, jak często zdarzały Ci się opisane sytuacje związane z hazardem. Sprawdź, jak obliczyć wynik i kiedy warto poszukać wsparcia. Autorzy: J. Ferris i H. Wynne

## Artykuły (`/artykuly` and `/artykuly/<adres>`)

Page texts (Artykuły – strona): h1: Arty<em>kuły</em> · intro: Krótkie teksty o lęku, ADHD, śnie i o tym, jak wygląda praca z psychologiem. · teaser h2: Najnowsze <em>teksty</em> · end: Chcesz porozmawiać o tym, co przeczytałaś lub przeczytałeś? Zapraszam na konsultację. · SEO title: Artykuły o lęku, ADHD i śnie | Natalia Pisarek
- Fixed: section label "Lista artykułów", filter group "Filtruj według tematu", first filter "Wszystkie", count "Widoczne artykuły — 4 z 4", card link "Czytaj", end button "Umów wizytę", back links "Strona główna" / "Artykuły" / "Wszystkie artykuły".
- Topics, in Natalia's order: Lęk i stres · ADHD · Diagnoza · Sen · Pierwsza wizyta

Articles, newest first:
1. **Lęk, który nie mija. Kiedy warto poszukać pomocy?** — 12 grudnia 2026 — Lęk i stres — cover: two circles on blush. Lead: Lęk to naturalna reakcja organizmu. Gdy jednak zaczyna decydować o tym, gdzie chodzisz i z kim się spotykasz, warto przyjrzeć mu się bliżej.
2. **ADHD u dorosłych – jak może wyglądać na co dzień** — 28 listopada 2026 — ADHD, Diagnoza — cover: rose wave on wine. Lead: Spóźnienia, niedokończone projekty i poczucie, że „wszyscy dają radę, tylko nie ja”. Opisuję, jak ADHD wygląda w dorosłym życiu i od czego zaczyna się diagnoza.
3. **Sen a stres: błędne koło i jak je przerwać** — 14 listopada 2026 — Sen, Lęk i stres — cover: oval and small paper circle on blush. Lead: Stres utrudnia zasypianie, a niewyspanie zwiększa napięcie następnego dnia. Kilka sprawdzonych sposobów, by przerwać to koło.
4. **Pierwsza wizyta u psychologa – czego się spodziewać?** — 30 października 2026 — Pierwsza wizyta — cover: line-coloured arch and wine circle on rose. Lead: Wiele osób długo odkłada pierwszą wizytę, bo nie wie, jak przebiega. Wyjaśniam krok po kroku, jak wygląda pierwsze spotkanie.

Body of article 1 (the others follow the same pattern: a paragraph, h2, a bullet or numbered list, paragraphs, h2, a paragraph):
> Każdy z nas czasem się boi. Lęk pomaga zauważyć zagrożenie i przygotować się do działania. **Kłopot zaczyna się wtedy, gdy lęk pojawia się bez wyraźnego powodu albo nie mija przez wiele tygodni.**
> ## Sygnały, które warto zauważyć
> - unikasz miejsc lub sytuacji, które wcześniej były dla Ciebie zwyczajne,
> - martwisz się przez większość dnia i trudno Ci przestać,
> - masz kłopot ze snem, czujesz kołatanie serca lub napięcie w ciele.
>
> Takie sygnały mogą mieć różne przyczyny, także związane ze zdrowiem fizycznym, dlatego warto porozmawiać o nich również z lekarzem. W zakładce [Dla pacjenta](/dla-pacjenta) znajdziesz krótkie kwestionariusze. Ich wynik nie jest diagnozą, ale może być dobrym początkiem rozmowy.
> ## Co możesz zrobić już dziś
> Zacznij od obserwacji: kiedy lęk jest silniejszy, a kiedy słabnie. Takie notatki bardzo pomagają na pierwszym spotkaniu.
>
> Jeśli czujesz, że Twoje bezpieczeństwo jest zagrożone, nie czekaj na umówiony termin – zadzwoń pod numer 112.

## 404

eyebrow: Błąd 404 · h1: Nie ma <em>takiej strony</em> · text: Adres mógł się zmienić albo wkradła się do niego literówka. · buttons: Strona główna (paper button) · Kontakt (plain link)

## Polityka prywatności

Title: Polityka prywatności. Two versions (without and with the contact form), each with h2 sections: Kto odpowiada za dane? · Kontakt telefoniczny i e-mailowy / Formularz i kontakt bezpośredni · Gdzie trafiają dane? · Twoje prawa · Przeglądanie strony.
