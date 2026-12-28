// The phone number, email, addresses and business details from Dane kontaktowe, with the links made
// from them. The pages, the privacy policy and the structured data read them here; the contact form gets them as props.

import { daneKontaktowe } from './content';
import { hasFirmDetails } from './model';

export type Address = {
  /** The practice's own name, when the place has one. */
  placeName?: string;
  street: string;
  /** The street as it reads after "przy". */
  streetAfterPrzy: string;
  city: string;
  mapHref: string;
};

type Contact = {
  phone: { text: string; number: string; href: string };
  email: { text: string; href: string };
  instagram: { text: string; label: string; href: string };
  znanyLekarz: { profileHref: string; reviewsHref: string };
  /** The first is the practice's main address. */
  addresses: readonly [Address, Address];
  /** The business details, once the name, address and NIP are filled in. */
  firm?: { name: string; address: string; nip: string; regon?: string };
};

const { telefon, email, instagram, znanyLekarz, gabinet1, gabinet2, daneFirmy } = daneKontaktowe;

function address(place: { nazwa?: string; ulica: string; ulicaPoPrzy: string; miasto: string; linkDoMapy: string }): Address {
  return {
    ...(place.nazwa ? { placeName: place.nazwa } : {}),
    street: place.ulica,
    streetAfterPrzy: place.ulicaPoPrzy,
    city: place.miasto,
    mapHref: place.linkDoMapy,
  };
}

/** The number as it is dialled: the shown text without spaces or dashes. */
const phoneNumber = telefon.replace(/[\s-]/g, '');

export const contact: Contact = {
  phone: { text: telefon, number: phoneNumber, href: `tel:${phoneNumber}` },
  email: { text: email, href: `mailto:${email}` },
  instagram: { text: instagram.nazwa, label: `Instagram ${instagram.nazwa}`, href: instagram.adres },
  znanyLekarz: { profileHref: znanyLekarz.profil, reviewsHref: znanyLekarz.opinie },
  addresses: [address(gabinet1), address(gabinet2)],
  ...(daneFirmy && hasFirmDetails(daneFirmy)
    ? { firm: { name: daneFirmy.nazwa, address: daneFirmy.adres, nip: daneFirmy.nip, ...(daneFirmy.regon ? { regon: daneFirmy.regon } : {}) } }
    : {}),
};
