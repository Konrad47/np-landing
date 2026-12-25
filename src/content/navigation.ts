export type NavigationLink = { text: string; href: string };

export const patientLink: NavigationLink = { text: 'Dla pacjenta', href: '/dla-pacjenta' };
export const articlesLink: NavigationLink = { text: 'Artykuły', href: '/artykuly' };
export const privacyLink: NavigationLink = { text: 'Polityka prywatności', href: '/prywatnosc' };
/** Shown only while the terms page is on. */
export const termsLink: NavigationLink = { text: 'Regulamin', href: '/regulamin' };
/** For the other pages. On the home page the same text leads to `#kontakt`. */
export const contactLink: NavigationLink = { text: 'Kontakt', href: '/#kontakt' };

/** The menu in the home page's header. */
export const menuLinks: NavigationLink[] = [
  { text: 'O mnie', href: '#o-mnie' },
  { text: 'Jak pomagam', href: '#wsparcie' },
  { text: 'Diagnoza ADHD', href: '#adhd' },
  { text: 'Opinie', href: '#opinie' },
  patientLink,
  { text: 'FAQ', href: '#faq' },
];

/** The menu, with "Artykuły" after "Dla pacjenta" while there is an article to read. */
export function menuLinksFor(hasArticles: boolean): NavigationLink[] {
  if (!hasArticles) return menuLinks;
  return menuLinks.flatMap((link) => (link === patientLink ? [link, articlesLink] : [link]));
}
