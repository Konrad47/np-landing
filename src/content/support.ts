/** What Natalia helps with: the foldable entries of the section "wsparcie". */
export type SupportArea = {
  title: string;
  text: string;
  link?: { text: string; href: string };
};

export const supportAreas: SupportArea[] = [
  {
    title: 'Rozstanie, strata i żałoba',
    text: 'Po stracie bliskiej osoby zmieniają się też codzienne rytuały i plany. Podczas spotkań jest miejsce na żal, złość, tęsknotę i szukanie własnego sposobu na życie po zmianie.',
  },
  {
    title: 'ADHD i spektrum autyzmu',
    text: 'Jeśli codzienne obowiązki lub kontakty z innymi Cię przeciążają, przyjrzymy się tym sytuacjom. Poszukamy sposobów na odpoczynek, organizację dnia i komunikowanie potrzeb.',
    link: { text: 'Więcej o diagnozie ADHD', href: '#adhd' },
  },
  {
    title: 'Lęk, napięcie i obniżony nastrój',
    text: 'Pomagam osobom doświadczającym lęku, przewlekłego napięcia i depresji. Wspólnie sprawdzimy, jak myśli, emocje i zachowania wpływają na siebie w trudnych chwilach.',
  },
  {
    title: 'Przemoc w relacjach i trauma',
    text: 'Wspieram w odzyskiwaniu poczucia bezpieczeństwa, stawianiu granic i odbudowywaniu zaufania do siebie. To Ty decydujesz, kiedy chcesz wracać do konkretnych wspomnień.',
  },
];
