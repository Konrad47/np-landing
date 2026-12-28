import type { Visibility } from './visibility.ts';

export type NavigationLink = { text: string; href: string };

export const patientLink: NavigationLink = { text: 'Dla pacjenta', href: '/dla-pacjenta' };
export const articlesLink: NavigationLink = { text: 'Artykuły', href: '/artykuly' };
export const privacyLink: NavigationLink = { text: 'Polityka prywatności', href: '/prywatnosc' };
/** Shown only while the terms page is on. */
export const termsLink: NavigationLink = { text: 'Regulamin', href: '/regulamin' };
/** For the other pages. On the home page the same text leads to `#kontakt`. */
export const contactLink: NavigationLink = { text: 'Kontakt', href: '/#kontakt' };

/** The menu in the home page's header, in order, each link with the part of the site it leads to. */
const menuLinks: [keyof Visibility, NavigationLink][] = [
  ['oMnie', { text: 'O mnie', href: '#o-mnie' }],
  ['jakPomagam', { text: 'Jak pomagam', href: '#wsparcie' }],
  ['diagnozaAdhd', { text: 'Diagnoza ADHD', href: '#adhd' }],
  ['opinie', { text: 'Opinie', href: '#opinie' }],
  ['dlaPacjenta', patientLink],
  ['artykuly', articlesLink],
  ['faq', { text: 'FAQ', href: '#faq' }],
];

/** The menu, without the links to hidden parts. */
export function menuLinksFor(visibility: Visibility): NavigationLink[] {
  return menuLinks.flatMap(([part, link]) => (visibility[part] ? [link] : []));
}

/**
 * Where "Umów wizytę" leads: to Terminy while it is shown, to Kontakt otherwise. `onHome` keeps the
 * link on the page; elsewhere it leads to the home page. The caller passes the flag, so this file
 * never loads the content.
 */
export function bookingHref(terminyShown: boolean, onHome: boolean): string {
  return `${onHome ? '' : '/'}#${terminyShown ? 'terminy' : 'kontakt'}`;
}
