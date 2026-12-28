// A consultation type as the pages show it, and its labels. Client code imports this, so it must
// not import the content model, the booking switch or the build-time reader.

export type ConsultationType = {
  slug: string;
  title: string;
  minutes: number;
  /** Plain text; '' when Cal.com has none. */
  description: string;
  /** In grosze. */
  price: number;
  currency: string;
};

/** "150 zł", "12,50 zł" or "bezpłatnie", from grosze. */
export function priceLabel(grosze: number): string {
  if (grosze === 0) return 'bezpłatnie';
  // Not trailingZeroDisplay: an older browser ignores it and would differ from the prerendered page.
  const digits = grosze % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat('pl-PL', {
    style: 'currency',
    currency: 'PLN',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(grosze / 100);
}

export function durationLabel(minutes: number): string {
  return `${minutes} min`;
}

/** The line under a type's title: "50 min · 150 zł". */
export function typeLabel({ minutes, price }: Pick<ConsultationType, 'minutes' | 'price'>): string {
  return `${durationLabel(minutes)} · ${priceLabel(price)}`;
}
