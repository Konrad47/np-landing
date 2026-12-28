// Which parts of the site are shown, from the Studio's switches. Pure and without imports, so that
// next.config.ts can load it before the build, and the client header can import its type.

/** Each switchable part of the site: `true` while it is shown. */
export type Visibility = {
  readonly cytat: boolean;
  /** O mnie, and Liczby with it. */
  readonly oMnie: boolean;
  readonly jakPomagam: boolean;
  readonly diagnozaAdhd: boolean;
  readonly opinie: boolean;
  readonly faq: boolean;
  readonly terminy: boolean;
  readonly dlaPacjenta: boolean;
  readonly regulamin: boolean;
  /** The articles: the list page, every article and the links to them. Needs a published article. */
  readonly artykuly: boolean;
  /** The newest articles on the home page. Needs `artykuly`. */
  readonly zajawkaArtykulow: boolean;
};

type Switch = { readonly wlaczony?: boolean } | undefined;

/** The switches as content.generated.json holds them, by document. A missing one counts as on. */
export type VisibilitySwitches = {
  readonly cytat?: Switch;
  readonly oMnie?: Switch;
  readonly jakPomagam?: Switch;
  readonly diagnozaAdhd?: Switch;
  readonly opinieNaglowek?: Switch;
  readonly faqNaglowek?: Switch;
  readonly terminy?: Switch;
  readonly dlaPacjenta?: Switch;
  readonly regulamin?: Switch;
  readonly artykulyStrona?: { readonly wlaczony?: boolean; readonly zajawkaWlaczona?: boolean } | undefined;
};

/** The map of shown parts. A part is shown unless its switch is stored `false`. */
export function visibilityOf(content: VisibilitySwitches, articleCount: number): Visibility {
  const shown = (part: Switch) => part?.wlaczony !== false;
  const artykuly = content.artykulyStrona?.wlaczony !== false && articleCount > 0;
  return {
    cytat: shown(content.cytat),
    oMnie: shown(content.oMnie),
    jakPomagam: shown(content.jakPomagam),
    diagnozaAdhd: shown(content.diagnozaAdhd),
    opinie: shown(content.opinieNaglowek),
    faq: shown(content.faqNaglowek),
    terminy: shown(content.terminy),
    dlaPacjenta: shown(content.dlaPacjenta),
    regulamin: shown(content.regulamin),
    artykuly,
    zajawkaArtykulow: artykuly && content.artykulyStrona?.zajawkaWlaczona !== false,
  };
}

/** The sections of the home page a link may lead to, by their `id`, with the part that shows each. */
const sectionParts = new Map<string, keyof Visibility>([
  ['poznajmy', 'cytat'],
  ['o-mnie', 'oMnie'],
  ['wsparcie', 'jakPomagam'],
  ['adhd', 'diagnozaAdhd'],
  ['opinie', 'opinie'],
  // The section with this id is the home page's teaser, not the /artykuly page.
  ['artykuly', 'zajawkaArtykulow'],
  ['faq', 'faq'],
  ['terminy', 'terminy'],
]);

/** The pages that can be switched off, with the part that shows each. */
const pageParts = new Map<string, keyof Visibility>([
  ['/artykuly', 'artykuly'],
  ['/dla-pacjenta', 'dlaPacjenta'],
  ['/regulamin', 'regulamin'],
]);

/** The part a link address leads to: a home page section (`#id`, `/#id`) or a page, every article included. */
function partOf(href: string): keyof Visibility | undefined {
  const section = /^\/?#(.*)$/.exec(href);
  if (section) return sectionParts.get(section[1] ?? '');
  const path = href.replace(/[?#].*$/, '').replace(/\/$/, '');
  return pageParts.get(path.startsWith('/artykuly/') ? '/artykuly' : path);
}

/** Whether a link address leads to a part of the site that is not shown. */
export function isHiddenHref(href: string, visibility: Visibility): boolean {
  const part = partOf(href);
  return part !== undefined && !visibility[part];
}
