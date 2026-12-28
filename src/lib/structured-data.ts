import type { BlogPosting, Graph, LocalBusiness, Person, PostalAddress, Thing, WebSite, WithContext } from 'schema-dts';
import { contact } from '@/content/contact';
import { type Article, diagnozaAdhd, ustawieniaSeo, visibility } from '@/content/content';
import { packageNoun } from '@/content/shared';
import photos from '@/lib/photos.generated.json';
import { currentOrigin } from '@/lib/site';

// Structured data of the home page and of an article page. Every fact here is also visible on the page.

const businessName = 'W drodze do siebie – Natalia Pisarek';
const personName = 'Natalia Pisarek';
/** The person's id in both graphs; relative without a domain. */
const personIdOf = (origin: string) => `${origin}/#natalia-pisarek`;

/** The services offered, as the home page lists them; the third is the ADHD package, with its price, while Diagnoza ADHD is shown. */
function services(): { name: string; price?: string }[] {
  const { usluga1, usluga2 } = ustawieniaSeo.daneWyszukiwarek;
  const offered = [{ name: usluga1 }, { name: usluga2 }];
  if (!visibility.diagnozaAdhd) return offered;
  const { naglowek, cena, liczbaSpotkan } = diagnozaAdhd;
  const heading = naglowek[0].children.map((span) => span.text).join('');
  return [...offered, { name: `${heading} – pakiet ${liczbaSpotkan} ${packageNoun(liczbaSpotkan)}`, price: `${cena}.00` }];
}

/** One typed graph of the practice and its psychologist; the site as well, with a domain. */
export function structuredData(): Graph {
  const origin = currentOrigin();
  // Without a domain the objects link through relative ids.
  const businessId = `${origin}/#praktyka`;
  const personId = personIdOf(origin);

  const addresses = contact.addresses.map(
    (a): PostalAddress => ({
      '@type': 'PostalAddress',
      streetAddress: a.street,
      addressLocality: a.city,
      addressCountry: 'PL',
    }),
  );

  const portrait = photos['natalia-pisarek'][0]?.file;
  const { zawod, uczelnia, towarzystwo } = ustawieniaSeo.daneWyszukiwarek;
  const person: Person = {
    '@type': 'Person',
    '@id': personId,
    name: personName,
    jobTitle: zawod,
    alumniOf: { '@type': 'CollegeOrUniversity', name: uczelnia },
    memberOf: { '@type': 'Organization', name: towarzystwo },
    worksFor: { '@id': businessId },
    ...(origin && portrait ? { image: origin + portrait } : {}),
  };

  const business: LocalBusiness = {
    '@type': 'LocalBusiness',
    '@id': businessId,
    name: businessName,
    telephone: contact.phone.number,
    email: contact.email.text,
    sameAs: [contact.znanyLekarz.profileHref, contact.instagram.href],
    address: addresses,
    location: contact.addresses.map((a, i) => ({
      '@type': 'Place' as const,
      ...(a.placeName ? { name: a.placeName } : {}),
      address: addresses[i] as PostalAddress,
      hasMap: a.mapHref,
    })),
    employee: { '@id': personId },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Wsparcie psychologiczne',
      itemListElement: services().map((s) => ({
        '@type': 'Offer' as const,
        ...(s.price ? { price: s.price, priceCurrency: 'PLN' } : {}),
        itemOffered: { '@type': 'Service' as const, name: s.name },
      })),
    },
    ...(origin ? { url: origin, image: origin + '/udostepnianie.jpg', logo: origin + '/img/logo.svg' } : {}),
  };

  const graph: Thing[] = [business, person];
  if (origin) {
    const site: WebSite = { '@type': 'WebSite', '@id': `${origin}/#strona`, name: businessName, url: origin, inLanguage: 'pl' };
    graph.push(site);
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}

/** One article as a `BlogPosting`. The article page renders it only with a domain. */
export function articleStructuredData(article: Article): WithContext<BlogPosting> {
  const origin = currentOrigin();
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: article.tytul,
    description: article.wstep,
    datePublished: article.data,
    image: origin + article.okladka.sharing.file,
    author: { '@type': 'Person', '@id': personIdOf(origin), name: personName, url: `${origin}/` },
    mainEntityOfPage: `${origin}/artykuly/${article.adres}`,
    inLanguage: 'pl',
  };
}

/** The graph as the text of a `script type="application/ld+json"`; `<` is escaped so no text can close the tag. */
export function structuredDataJson(data: Graph | WithContext<BlogPosting> = structuredData()): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
