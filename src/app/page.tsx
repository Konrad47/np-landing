import { Reveals } from '@/components/reveals';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { pageMetadata, pages } from '@/lib/site';
import { structuredDataJson } from '@/lib/structured-data';
import { About } from '@/sections/about';
import { Adhd } from '@/sections/adhd';
import { Booking } from '@/sections/booking';
import { Contact } from '@/sections/contact';
import { Faq } from '@/sections/faq';
import { Hero } from '@/sections/hero';
import { Intro } from '@/sections/intro';
import { Reviews } from '@/sections/reviews';
import { Support } from '@/sections/support';

export const metadata = pageMetadata(pages.home);

export default function HomePage() {
  return (
    <>
      <a className="skip" href="#tresc">Przejdź do treści</a>
      <SiteHeader />
      <main id="tresc">
        <Hero />
        <Intro />
        <About />
        <Support />
        <Adhd />
        <Reviews />
        <Faq />
        <Booking />
        <Contact />
      </main>
      <SiteFooter />
      <Reveals />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredDataJson() }} />
    </>
  );
}
