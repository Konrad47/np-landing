# Strings — Polish (the site's only locale)

There is no i18n catalogue. Editable texts live in Sanity; the committed copy of today's content is
`assets/content/seed.ndjson`, which the build turns into `src/content/content.generated.json`. Fixed
UI labels are written in the components and in `src/content/navigation.ts`. Below, `*word*` marks the
italic accent (`em`) of a heading, `**word**` bold; tokens are shown filled with today's values
(`{od roku}` = 2022, `{długość sesji}` = 50 minut, `{e-mail}` = the address below).

## Navigation and fixed labels (code)

- Menu (home header): O mnie · Jak pomagam · Diagnoza ADHD · Opinie · Dla pacjenta · FAQ
- Header button: Kontakt · menu button label: Menu główne · skip link: Przejdź do treści
- Brand: Natalia Pisarek
- Footer (home): Natalia Pisarek · Dla pacjenta · @psychologowanko · Polityka prywatności · Wróć na górę
- Footer (other pages): Natalia Pisarek · @psychologowanko · Polityka prywatności · Kontakt
- Hero button: Umów wizytę · scroll button label: Przewiń do wprowadzenia
- Stats label: Moje doświadczenie
- ADHD price line: Pakiet 5 spotkań z diagnozą **1000 zł** · link: Zapytaj o diagnozę
- Reviews: ★★★★★ (label "5 na 5 gwiazdek") · Poprzednia opinia · Następna opinia · Wszystkie opinie na ZnanyLekarz
- Kontakt card: Telefon · E-mail · Jak przetwarzam dane?
- Patient page: Strona główna (back link) · Pobierz same karty punktacji (PDF) · filter group label: Filtruj według tematu · count: Widoczne skale — 10 z 10 · Umów wizytę
- Privacy page: ← Wróć do kontaktu
- 404: Strona główna · Kontakt

### Contact form (built only with `CONTACT_FORM=on`; off today)

- Fields: Imię · Adres e-mail · Wiadomość (opcjonalnie) — placeholder "Np. Kiedy jest najbliższy wolny termin online?"
- Hint: Dla swojej prywatności pomiń informacje o zdrowiu i przebiegu leczenia. Jak przetwarzam dane?
- Button: Wyślij wiadomość · while sending: Wysyłanie…
- No JavaScript: Do wysłania formularza potrzebny jest JavaScript. Możesz też zadzwonić lub napisać do mnie e-mail.
- Sent: Dziękuję za wiadomość. Odpowiem na podany adres e-mail.
- Invalid: Sprawdź zaznaczone pola i spróbuj ponownie.
- Turnstile failed: Nie udało się sprawdzić zabezpieczenia przed spamem. Spróbuj ponownie albo skontaktuj się ze mną telefonicznie (+48 731 003 886) lub e-mailem (natalia.pisarek.psycholog@gmail.com).
- Sending failed: Nie udało się potwierdzić wysyłki. Skontaktuj się ze mną telefonicznie (…) lub e-mailem (…).
- Field errors (`src/contact-form/schema.ts`): Wpisz imię. · Wpisz imię w jednym wierszu. · Imię może mieć najwyżej 60 znaków. · Sprawdź adres e-mail. · Wiadomość może mieć najwyżej 700 znaków.

## Contact details (Dane kontaktowe)

- Telefon: +48 731 003 886 · E-mail: natalia.pisarek.psycholog@gmail.com · Instagram: @psychologowanko
- Gabinet 1: ul. Fryderyka Chopina 12/3, Lublin
- Gabinet 2: Równowaga, ul. Koncertowa 32c, Lublin
- Od roku: 2022 · Długość sesji: 50 minut

## Home page (in order)

**Powitanie (hero)** — eyebrow: Online i w Lublinie · h1: W drodze *do siebie* · subtitle: Psychoterapia i wsparcie psychologiczne

**Cytat (intro)** — „W drodze do siebie” powstało z potrzeby stworzenia *bezpiecznej przestrzeni* w świecie pełnym pośpiechu, presji i nieustannego chaosu. Możesz tu na chwilę się zatrzymać i wrócić do siebie. — Natalia Pisarek · Psycholożka, psychoterapeutka CBT w trakcie szkolenia

**O mnie** — eyebrow: O mnie · h2: Cześć, mam na imię *Natalia*
- Od 2022 roku jestem psycholożką. Obecnie szkolę się w psychoterapii poznawczo-behawioralnej (CBT). Pracuję głównie online, a w Lublinie przyjmuję też w dwóch gabinetach.
- Szczególnie bliska jest mi praca z osobami po rozstaniu. Czasem po zakończeniu relacji trudno przypomnieć sobie, co lubisz, czego potrzebujesz i jak chcesz spędzać czas. Możemy przyjrzeć się temu razem.
- Łączę narzędzia CBT z uważnością na ciało i emocje. Szanuję Twoje tempo i to, ile chcesz o sobie opowiedzieć.
- Fold: Wykształcenie i doświadczenie
  - Ukończyłam jednolite studia magisterskie z psychologii na Katolickim Uniwersytecie Lubelskim. Podczas studiów zajmowałam się psychologią kliniczną i psychologią osobowości.
  - Jestem w trakcie czteroletniego szkolenia w Akademii Psychoterapii InterEgo. Należę do Polskiego Towarzystwa Terapii Poznawczej i Behawioralnej.
  - Uczestniczyłam w Studium Polskiego Towarzystwa Dialogu Motywującego. Jestem też certyfikowaną doradczynią zawodową i asystentką terapii uzależnień.
  - Regularnie korzystam z superwizji. Sama przeszłam dwuletnią terapię.
- Photo alt: Natalia Pisarek, psycholożka w Lublinie

**Liczby** — ponad 3000 / sesji psychoterapii i poradnictwa · ponad 1000 / godzin szkoleń · od 2022 r. / w zawodzie psychologa

**Jak pomagam** — eyebrow: Psychoterapia CBT · h2: W czym mogę Cię *wesprzeć?*
- Intro: Możesz przyjść z konkretnym pytaniem albo po prostu z poczuciem, że ostatnio jest Ci trudno. Na pierwszej konsultacji wspólnie ustalimy, od czego zacząć.
- Rozstanie, strata i żałoba — Po stracie bliskiej osoby zmieniają się też codzienne rytuały i plany. Podczas spotkań jest miejsce na żal, złość, tęsknotę i szukanie własnego sposobu na życie po zmianie.
- ADHD i spektrum autyzmu — Jeśli codzienne obowiązki lub kontakty z innymi Cię przeciążają, przyjrzymy się tym sytuacjom. Poszukamy sposobów na odpoczynek, organizację dnia i komunikowanie potrzeb. — link: Więcej o diagnozie ADHD (#adhd)
- Lęk, napięcie i obniżony nastrój — Pomagam osobom doświadczającym lęku, przewlekłego napięcia i depresji. Wspólnie sprawdzimy, jak myśli, emocje i zachowania wpływają na siebie w trudnych chwilach.
- Przemoc w relacjach i trauma — Wspieram w odzyskiwaniu poczucia bezpieczeństwa, stawianiu granic i odbudowywaniu zaufania do siebie. To Ty decydujesz, kiedy chcesz wracać do konkretnych wspomnień.
- Photo alt: Latarnia morska wśród fal o świcie

**Diagnoza ADHD** — eyebrow: Diagnostyka psychologiczna · h2: Diagnoza ADHD *u dorosłych* · price: Pakiet 5 spotkań z diagnozą 1000 zł
- Trudno Ci skupić się na rozmowie, pamiętać o terminach albo dokończyć rozpoczęte zadania? Takie trudności mogą mieć różne przyczyny. Diagnoza pomaga sprawdzić, czy wiążą się z ADHD.
- W diagnozie osób dorosłych korzystam z wywiadu **DIVA-5**. Rozmawiamy o tym, jak wygląda Twoje życie teraz i czy podobne trudności pojawiały się już w dzieciństwie.
- Stosuję też testy, które pomagają odróżnić ADHD od innych zaburzeń. Uzupełniam badanie o Inwentarz Osobowości **NEO-PI-R**, żeby lepiej poznać Twoje cechy osobowości.

**Opinie** — h2: Opinie *pacjentów*. 15 reviews, in order, each with a date:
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

**FAQ** — eyebrow: FAQ · h2: Przed pierwszym *spotkaniem*
- Jak umówić wizytę? — Żeby umówić się na sesję online, zobacz, jak zapytać o wolny termin. Spotkanie trwa 50 minut. Jeśli wolisz wizytę w gabinecie lub chcesz porozmawiać o diagnozie ADHD, napisz do mnie. Termin potwierdzę osobiście.
- Co przygotować na pierwszą konsultację? — Możesz zapisać pytania lub kilka sytuacji, o których chcesz opowiedzieć. Jeśli trudno Ci ubrać to w słowa, zaczniemy od rozmowy o tym, jak wygląda Twój dzień.
- Jak wygląda psychoterapia online? — Rozmawiamy przez połączenie wideo. Przyda Ci się stabilny internet, kamera, mikrofon i spokojne miejsce, w którym możesz swobodnie mówić. Sposób połączenia ustalimy przed spotkaniem.
- Gdzie w Lublinie odbywają się spotkania? — Przyjmuję przy ul. Fryderyka Chopina 12/3 oraz w gabinecie Równowaga przy ul. Koncertowej 32c w Lublinie. Jeśli zależy Ci na wizycie stacjonarnej, wspomnij o tym podczas ustalania terminu.
- Na czym polega terapia CBT? — W terapii poznawczo-behawioralnej przyglądamy się konkretnym sytuacjom i temu, jak je interpretujesz, co czujesz i jak reagujesz. Wspólnie ustalamy cele i sprawdzamy, jakie zmiany pomagają Ci w codziennym życiu.

**Terminy** — eyebrow: Terminy · h2: Umów *spotkanie*
- Sesja online trwa **50 minut**. Zadzwoń lub napisz do mnie, a wspólnie wybierzemy dogodny termin. Potwierdzę go osobiście i podam, jak się połączyć.
- Jeśli wolisz spotkać się w Lublinie, powiedz mi o tym od razu.
- Card: O najbliższe wolne terminy zapytaj telefonicznie lub e-mailem.

**Kontakt** — eyebrow: Kontakt · h2: Dobrze, że *jesteś!*
- Intro: Możesz zadać pytanie albo umówić wizytę online lub w gabinecie. Wystarczy kilka słów.
- Card heading: Zadzwoń lub napisz · note: Dla swojej prywatności pomiń informacje o zdrowiu i przebiegu leczenia.

## Dla pacjenta (/dla-pacjenta)

- h1: Dla *pacjenta* · intro: Wybierz kwestionariusz, odpowiedz na pytania i sprawdź, jak obliczyć wynik.
- h2: Kwestionariusze *i skale*
- Kwestionariusze pomagają w badaniu przesiewowym lub ocenie nasilenia objawów. **Wynik nie jest diagnozą i nie zastępuje rozmowy ze specjalistą zdrowia psychicznego.**
- **OCI, PGSI, MDQ, LSAS i PHQ-9** możesz wypełnić w czytniku PDF lub wydrukować. Wynik obliczysz samodzielnie według instrukcji. ITQ i DUDIT też zawierają pytania. Przy pozostałych skalach otwórz pytania u źródła. Strona nie zbiera Twoich odpowiedzi.
- Filters: Wszystkie · ADHD i autyzm · Nastrój i emocje · Lęk i stres · Substancje i hazard
- Closing: Chcesz omówić swój wynik lub dowiedzieć się, jak przebiega diagnoza? Zapraszam na konsultację.

| Short name | Title | Topic | Scope | PDF | Source links |
|---|---|---|---|---|---|
| ASRS v1.1 | ADHD u dorosłych | ADHD i autyzm | 18 pytań · ostatnie 6 miesięcy | Karta odpowiedzi i punktacja | Otwórz 18 pytań (PDF) |
| AQ | Cechy spektrum autyzmu | ADHD i autyzm | 50 stwierdzeń · osoby dorosłe | Karta odpowiedzi i punktacja | Otwórz 50 stwierdzeń (PDF) |
| PHQ-9 | Objawy depresji | Nastrój i emocje | 9 pytań · ostatnie 2 tygodnie | Pytania i punktacja | — |
| MDQ | Zmiany nastroju i energii | Nastrój i emocje | 13 objawów i 4 pytania dodatkowe · całe życie | Pytania i punktacja | — |
| ITQ | Reakcje po traumie | Lęk i stres | Opis wydarzenia i 18 ocen · dwie części | Pytania i punktacja | — |
| OCI | Natrętne myśli i czynności | Lęk i stres | 42 stwierdzenia · ostatni miesiąc | Pytania i punktacja | — |
| BSL-23 | Nasilenie objawów borderline | Nastrój i emocje | 23 pozycje · ostatni tydzień | Karta odpowiedzi i punktacja | Pytania w wersji żeńskiej (PDF) · Pytania w wersji męskiej (PDF) |
| LSAS | Lęk społeczny | Lęk i stres | 24 sytuacje · ostatni tydzień | Pytania i punktacja | — |
| DUDIT | Używanie substancji | Substancje i hazard | 11 pytań · bez alkoholu | Pytania i punktacja | — |
| PGSI | Hazard i jego konsekwencje | Substancje i hazard | 9 pytań · ostatnie 12 miesięcy | Pytania i punktacja | — |

Descriptions and authors per card are in `reference/dla-pacjenta.html`.

## Polityka prywatności (/prywatnosc)

h1: Polityka prywatności. Sections (h2): Kto odpowiada za dane? · Kontakt telefoniczny i e-mailowy
(with the form: Formularz i kontakt bezpośredni) · Gdzie trafiają dane? · Twoje prawa · Przeglądanie strony.

## 404

eyebrow: Błąd 404 · h1: Nie ma *takiej strony* · Adres mógł się zmienić albo wkradła się do niego literówka. · Strona główna · Kontakt

## Page titles (SEO)

- Home: Psycholog Lublin i online | Psychoterapia CBT – Natalia Pisarek
- Dla pacjenta: Kwestionariusze przesiewowe i skale | Natalia Pisarek
- Privacy: Polityka prywatności | Natalia Pisarek · 404: Nie ma takiej strony | Natalia Pisarek
