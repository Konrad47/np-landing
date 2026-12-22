import type { ReactNode } from 'react';
import { contact } from './contact';

export type Question = { question: string; answer: ReactNode };

const [main, second] = contact.addresses;

export const faq: Question[] = [
  {
    question: 'Jak umówić wizytę?',
    answer: (
      <>
        Żeby umówić się na sesję online, <a href="#terminy">zobacz, jak zapytać o wolny termin</a>. Spotkanie trwa 50 minut. Jeśli wolisz wizytę w gabinecie lub chcesz porozmawiać o diagnozie ADHD, <a href="#kontakt">napisz do mnie</a>. Termin potwierdzę osobiście.
      </>
    ),
  },
  {
    question: 'Co przygotować na pierwszą konsultację?',
    answer: 'Możesz zapisać pytania lub kilka sytuacji, o których chcesz opowiedzieć. Jeśli trudno Ci ubrać to w słowa, zaczniemy od rozmowy o tym, jak wygląda Twój dzień.',
  },
  {
    question: 'Jak wygląda psychoterapia online?',
    answer: 'Rozmawiamy przez połączenie wideo. Przyda Ci się stabilny internet, kamera, mikrofon i spokojne miejsce, w którym możesz swobodnie mówić. Sposób połączenia ustalimy przed spotkaniem.',
  },
  {
    question: 'Gdzie w Lublinie odbywają się spotkania?',
    answer: (
      <>
        Przyjmuję przy {main.streetAfterPrzy} oraz w gabinecie {second.placeName} przy {second.streetAfterPrzy} w Lublinie. Jeśli zależy Ci na wizycie stacjonarnej, wspomnij o tym podczas ustalania terminu.
      </>
    ),
  },
  {
    question: 'Na czym polega terapia CBT?',
    answer: 'W terapii poznawczo-behawioralnej przyglądamy się konkretnym sytuacjom i temu, jak je interpretujesz, co czujesz i jak reagujesz. Wspólnie ustalamy cele i sprawdzamy, jakie zmiany pomagają Ci w codziennym życiu.',
  },
];
