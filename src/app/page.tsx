import { Disclosures } from '@/components/disclosures';
import { Reveals } from '@/components/reveals';
import { SiteFooter } from '@/components/site-footer';
import { InlineRichText } from '@/components/rich-text';
import { SiteHeader } from '@/components/site-header';
import { contact } from '@/content/contact';
import { opinieNaglowek, visibility } from '@/content/content';
import { menuLinksFor } from '@/content/navigation';
import { reviews } from '@/content/reviews';
import { pageMetadata, pages } from '@/lib/site';
import { structuredDataJson } from '@/lib/structured-data';
import { About } from '@/sections/about';
import { Adhd } from '@/sections/adhd';
import { Booking } from '@/sections/booking';
import { Contact } from '@/sections/contact';
import { Faq } from '@/sections/faq';
import { Hero } from '@/sections/hero';
import { Intro } from '@/sections/intro';
import { LatestArticles } from '@/sections/latest-articles';
import { Reviews } from '@/sections/reviews';
import { Support } from '@/sections/support';

export const metadata = pageMetadata(pages.home);

export default function HomePage() {
  // Each part switched off in the Studio is left out; hiding O mnie also hides Liczby, which it holds.
  return (
    <>
      <a className="skip" href="#tresc">Przejdź do treści</a>
      <SiteHeader menu={menuLinksFor(visibility)} />
      <main id="tresc">
        <Hero />
        {visibility.cytat && <Intro />}
        {visibility.oMnie && <About />}
        {visibility.jakPomagam && <Support />}
        {visibility.diagnozaAdhd && <Adhd />}
        {visibility.opinie && (
          <Reviews
            heading={<InlineRichText block={opinieNaglowek.naglowek[0]} />}
            reviews={reviews}
            allReviewsHref={contact.znanyLekarz.reviewsHref}
          />
        )}
        {visibility.zajawkaArtykulow && <LatestArticles />}
        {visibility.faq && <Faq />}
        {visibility.terminy && <Booking />}
        <Contact />
      </main>
      <SiteFooter />
      <Reveals />
      <Disclosures />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredDataJson() }} />
    </>
  );
}
