// The only place for the phone number, email and addresses. The pages, the form's messages,
// the privacy policy and the structured data all read it.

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
};

export const contact: Contact = {
  phone: { text: '+48 731 003 886', number: '+48731003886', href: 'tel:+48731003886' },
  email: {
    text: 'natalia.pisarek.psycholog@gmail.com',
    href: 'mailto:natalia.pisarek.psycholog@gmail.com',
  },
  instagram: {
    text: '@psychologowanko',
    label: 'Instagram @psychologowanko',
    href: 'https://www.instagram.com/psychologowanko/',
  },
  znanyLekarz: {
    profileHref: 'https://www.znanylekarz.pl/profil/natalia-pisarek',
    reviewsHref: 'https://www.znanylekarz.pl/profil/natalia-pisarek#profile-reviews',
  },
  addresses: [
    {
      street: 'ul. Fryderyka Chopina 12/3',
      streetAfterPrzy: 'ul. Fryderyka Chopina 12/3',
      city: 'Lublin',
      mapHref: 'https://www.google.com/maps/search/?api=1&query=Fryderyka+Chopina+12%2F3+Lublin',
    },
    {
      placeName: 'Równowaga',
      street: 'ul. Koncertowa 32c',
      streetAfterPrzy: 'ul. Koncertowej 32c',
      city: 'Lublin',
      mapHref: 'https://www.google.com/maps/search/?api=1&query=R%C3%B3wnowaga+Koncertowa+32c+Lublin',
    },
  ],
};
