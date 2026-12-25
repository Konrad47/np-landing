import { Disclosures } from '@/components/disclosures';
import { Reveals } from '@/components/reveals';
import { SiteFooter } from '@/components/site-footer';
import { InlineRichText } from '@/components/rich-text';
import { SiteHeader } from '@/components/site-header';
import { contact } from '@/content/contact';
import { articles, opinieNaglowek } from '@/content/content';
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
  const hasArticles = articles.length > 0;
  return (
    <>
      <a className="skip" href="#tresc">Przejdź do treści</a>
      <SiteHeader hasArticles={hasArticles} />
      <main id="tresc">
        <Hero />
        <Intro />
        <About />
        <Support />
        <Adhd />
        <Reviews
          heading={<InlineRichText block={opinieNaglowek.naglowek[0]} />}
          reviews={reviews}
          allReviewsHref={contact.znanyLekarz.reviewsHref}
        />
        <LatestArticles />
        <Faq />
        <Booking />
        <Contact />
      </main>
      <SiteFooter hasArticles={hasArticles} />
      <Reveals />
      <Disclosures />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredDataJson() }} />
    </>
  );
}
