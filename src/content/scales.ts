/** One questionnaire on /dla-pacjenta. Its PDF is `/materialy/<id>.pdf`. */
export type Scale = {
  id: string;
  name: string;
  title: string;
  topic: string;
  scope: string;
  description: string;
  authors: string;
  /** What the PDF holds. */
  pdf: string;
  /** Questions kept on other sites. */
  links: { text: string; href: string }[];
};

export const scales: Scale[] = [
  {
    id: 'asrs',
    name: 'ASRS v1.1',
    title: 'ADHD u dorosłych',
    topic: 'ADHD i autyzm',
    scope: '18 pytań · ostatnie 6 miesięcy',
    description: 'Odpowiedz na pytania z części A i B. Do wyniku przesiewowego wlicz tylko pierwsze sześć odpowiedzi. Pozostałe warto omówić na konsultacji.',
    authors: 'WHO, L. Adler, R.C. Kessler, T. Spencer i zespół',
    pdf: 'Karta odpowiedzi i punktacja',
    links: [
      {
        text: 'Otwórz 18 pytań (PDF)',
        href: 'https://e-psycholog.com.pl/wp-content/uploads/2026/11/ASRS_e_Psycholog_wyjustowana_z_zastrzezeniem.pdf',
      },
    ],
  },
  {
    id: 'aq',
    name: 'AQ',
    title: 'Cechy spektrum autyzmu',
    topic: 'ADHD i autyzm',
    scope: '50 stwierdzeń · osoby dorosłe',
    description: 'Przeczytaj przykłady, a potem zaznacz, na ile zgadzasz się z każdym z 50 stwierdzeń. Przykładów nie wliczaj do wyniku.',
    authors: 'S. Baron-Cohen, S. Wheelwright, R. Skinner, J. Martin i E. Clubley',
    pdf: 'Karta odpowiedzi i punktacja',
    links: [
      {
        text: 'Otwórz 50 stwierdzeń (PDF)',
        href: 'https://docs.autismresearchcentre.com/tests/AQ_Polish.pdf',
      },
    ],
  },
  {
    id: 'phq-9',
    name: 'PHQ-9',
    title: 'Objawy depresji',
    topic: 'Nastrój i emocje',
    scope: '9 pytań · ostatnie 2 tygodnie',
    description: 'Oceń nastrój, sen i energię. Jeśli pojawiają się myśli o śmierci lub zrobieniu sobie krzywdy, pilnie poszukaj pomocy niezależnie od wyniku.',
    authors: 'R.L. Spitzer, J.B.W. Williams, K. Kroenke i wsp.',
    pdf: 'Pytania i punktacja',
    links: [],
  },
  {
    id: 'mdq',
    name: 'MDQ',
    title: 'Zmiany nastroju i energii',
    topic: 'Nastrój i emocje',
    scope: '13 objawów i 4 pytania dodatkowe · całe życie',
    description: 'Zaznacz, jakie zmiany nastroju i energii zauważasz u siebie. Sprawdź, czy występowały w tym samym czasie i jak wpływały na Twoje życie.',
    authors: 'R.M.A. Hirschfeld i wsp.',
    pdf: 'Pytania i punktacja',
    links: [],
  },
  {
    id: 'itq',
    name: 'ITQ',
    title: 'Reakcje po traumie',
    topic: 'Lęk i stres',
    scope: 'Opis wydarzenia i 18 ocen · dwie części',
    description: 'Formularz zawiera pytania o trudne doświadczenie, emocje i relacje. Jeśli poczujesz zbyt duże napięcie, przerwij i poszukaj wsparcia.',
    authors: 'M. Cloitre i wsp.',
    pdf: 'Pytania i punktacja',
    links: [],
  },
  {
    id: 'oci',
    name: 'OCI',
    title: 'Natrętne myśli i czynności',
    topic: 'Lęk i stres',
    scope: '42 stwierdzenia · ostatni miesiąc',
    description: 'Oceń, jak bardzo poszczególne myśli i czynności przeszkadzały Ci w ostatnim miesiącu. Na końcu znajdziesz klucz do siedmiu podskal.',
    authors: 'E.B. Foa, M.J. Kozak, P.M. Salkovskis, M.E. Coles i N. Amir',
    pdf: 'Pytania i punktacja',
    links: [],
  },
  {
    id: 'bsl-23',
    name: 'BSL-23',
    title: 'Nasilenie objawów borderline',
    topic: 'Nastrój i emocje',
    scope: '23 pozycje · ostatni tydzień',
    description: 'Oblicz średnią i sprawdź nasilenie trudności. Skala zawiera pytania o samouszkodzenia. Wybierz odpowiadającą Ci formę językową.',
    authors: 'M. Bohus i wsp.',
    pdf: 'Karta odpowiedzi i punktacja',
    links: [
      {
        text: 'Pytania w wersji żeńskiej (PDF)',
        href: 'https://www.zi-mannheim.de/fileadmin/user_upload/downloads/forschung/PSM_downloads/BSL_23_PL_female.pdf',
      },
      {
        text: 'Pytania w wersji męskiej (PDF)',
        href: 'https://www.zi-mannheim.de/fileadmin/user_upload/downloads/forschung/PSM_downloads/BSL_23_PL_male.pdf',
      },
    ],
  },
  {
    id: 'lsas',
    name: 'LSAS',
    title: 'Lęk społeczny',
    topic: 'Lęk i stres',
    scope: '24 sytuacje · ostatni tydzień',
    description: 'Przy każdej sytuacji oceń osobno lęk i unikanie. Na ostatniej stronie znajdziesz miejsce na obie sumy oraz wynik łączny.',
    authors: 'M.R. Liebowitz',
    pdf: 'Pytania i punktacja',
    links: [],
  },
  {
    id: 'dudit',
    name: 'DUDIT',
    title: 'Używanie substancji',
    topic: 'Substancje i hazard',
    scope: '11 pytań · bez alkoholu',
    description: 'Na pierwszej stronie znajdziesz pytania, na drugiej wykaz substancji, a na trzeciej instrukcję obliczania wyniku.',
    authors: 'A.H. Berman, H. Bergman, T. Palmstierna i F. Schlyter',
    pdf: 'Pytania i punktacja',
    links: [],
  },
  {
    id: 'pgsi',
    name: 'PGSI',
    title: 'Hazard i jego konsekwencje',
    topic: 'Substancje i hazard',
    scope: '9 pytań · ostatnie 12 miesięcy',
    description: 'Zaznacz, jak często zdarzały Ci się opisane sytuacje związane z hazardem. Sprawdź, jak obliczyć wynik i kiedy warto poszukać wsparcia.',
    authors: 'J. Ferris i H. Wynne',
    pdf: 'Pytania i punktacja',
    links: [],
  },
];

export function pdfHref(scale: Scale): string {
  return `/materialy/${scale.id}.pdf`;
}

/** All scales, and all scoring cards, in one file each. */
export const bundles = [
  { text: 'Pobierz zestaw 10 skal (PDF)', href: '/materialy/kwestionariusze.pdf' },
  { text: 'Pobierz same karty punktacji (PDF)', href: '/materialy/punktacja.pdf' },
] as const;

export const allTopics = 'Wszystkie';

/** Filter names: everything first, then the topics in order of first appearance. */
export const topics: string[] = [allTopics, ...new Set(scales.map((scale) => scale.topic))];
