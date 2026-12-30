import { createFileRoute } from "@tanstack/react-router";

import { AboutSection } from "@/components/site/about-section";
import { BookingSection } from "@/components/site/booking-section";
import { FaqSection } from "@/components/site/faq-section";
import { GallerySection } from "@/components/site/gallery-section";
import { Hero } from "@/components/site/hero";
import { OfferSection } from "@/components/site/offer-section";
import { PricingSection } from "@/components/site/pricing-section";
import { ServicesSection } from "@/components/site/services-section";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { TestimonialsSection } from "@/components/site/testimonials-section";
import { faqs, salon } from "@/content/salon";
import { BookingProvider } from "@/features/booking/booking-context";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: salon.seo.title },
      { name: "description", content: salon.seo.description },
      { property: "og:title", content: salon.seo.title },
      { property: "og:description", content: salon.seo.description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          inLanguage: "fa",
          mainEntity: faqs.map((item) => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: { "@type": "Answer", text: item.answer },
          })),
        }),
      },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <BookingProvider>
      <SiteHeader />
      <main>
        <Hero />
        <ServicesSection />
        <PricingSection />
        <AboutSection />
        <GallerySection />
        <OfferSection />
        <TestimonialsSection />
        <FaqSection />
        <BookingSection />
      </main>
      <SiteFooter />
    </BookingProvider>
  );
}
