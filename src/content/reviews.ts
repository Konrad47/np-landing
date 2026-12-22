/** Reviews from ZnanyLekarz, quoted word for word, in the order they are shown. */
export type Review = {
  text: string;
  /** For machines, as in 2025-12-03. */
  date: string;
  /** For readers. */
  dateText: string;
};

export const reviews: Review[] = [
  {
    text: '„Spotkania z Panią Natalią okazały się dla mnie niezwykle wspierające — jej profesjonalizm i ciepło sprawiały, że każda sesja była bezpieczną przestrzenią do ważnych rozmów i zmian.”',
    date: '2025-12-03',
    dateText: '3 grudnia 2025',
  },
  {
    text: '„Przez cały proces diagnostyczny czułam się bardzo dobrze zaopiekowana.”',
    date: '2026-09-04',
    dateText: '4 września 2026',
  },
  {
    text: '„Przez te dwa lata bardzo dużo się o sobie nauczyłam i miałam okazję spojrzeć na wiele sytuacji z innej perspektywy.”',
    date: '2026-06-20',
    dateText: '20 czerwca 2026',
  },
  {
    text: '„Od Pani Natalii bije ciepło, każde spotkanie to bezpieczna przestrzeń, gdzie nic nie zostaje zlekceważone.”',
    date: '2023-05-15',
    dateText: '15 maja 2023',
  },
  {
    text: '„Pomogła mi w zrozumieniu i opisywaniu swoich emocji, co wcześniej było dla mnie dużą trudnością.”',
    date: '2025-09-25',
    dateText: '25 września 2025',
  },
  {
    text: '„Na każdym etapie leczenia czułam ogromne wsparcie i zaangażowanie.”',
    date: '2026-03-24',
    dateText: '24 marca 2026',
  },
  {
    text: '„Z całego serca polecam Panią Natalię jako psychoterapeutkę :)”',
    date: '2026-10-08',
    dateText: '8 października 2026',
  },
  {
    text: '„Czuję się zrozumiany i wysłuchany!”',
    date: '2023-09-26',
    dateText: '26 września 2023',
  },
  {
    text: '„Jestem zadowolona ze świetnego podejścia do pacjenta, profesjonalizmu i zaangażowania!”',
    date: '2023-01-10',
    dateText: '10 stycznia 2023',
  },
  {
    text: '„Bardzo miła i empatyczna Pani psycholog.”',
    date: '2026-05-28',
    dateText: '28 maja 2026',
  },
  {
    text: '„Pomogła mi zrozumieć samego siebie i w sposób jaki myślę.”',
    date: '2023-07-03',
    dateText: '3 lipca 2023',
  },
  {
    text: '„Ma pełne predyspozycje do tego aby pomagać ludziom.”',
    date: '2026-02-25',
    dateText: '25 lutego 2026',
  },
  {
    text: '„Na sesjach czułam się wysłuchana, otrzymałam dużo empatii i zrozumienia.”',
    date: '2023-06-14',
    dateText: '14 czerwca 2023',
  },
  {
    text: '„[…] bardzo cieszę się, że natrafiłam na Panią Natalię […]”',
    date: '2023-02-01',
    dateText: '1 lutego 2023',
  },
  {
    text: '„Serdecznie polecam osobom w takiej samej lub podobnej sytuacji, wymagających profesjonalnego wsparcia i empatii.”',
    date: '2026-08-12',
    dateText: '12 sierpnia 2026',
  },
];
