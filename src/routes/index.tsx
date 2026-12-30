import { createFileRoute } from "@tanstack/react-router";
import { Heart } from "lucide-react";

import { AboutSection } from "@/components/site/about-section";
import { Container } from "@/components/site/primitives";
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

/** Soft decorative divider that separates the hero from the next section. */
function SectionBridge() {
  return (
    <div aria-hidden="true" className="relative">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-linear-to-b from-blush-soft/80 via-blush-soft/30 to-transparent" />
      <Container className="relative flex items-center justify-center gap-4 py-8 sm:py-10">
        <span className="h-px w-16 bg-linear-to-l from-transparent to-blush-strong sm:w-32" />
        <span className="grid size-10 place-items-center rounded-full bg-blush-soft text-rosewood ring-1 ring-blush">
          <Heart className="size-4" strokeWidth={1.6} />
        </span>
        <span className="h-px w-16 bg-linear-to-r from-transparent to-blush-strong sm:w-32" />
      </Container>
    </div>
  );
}

function Index() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <SectionBridge />
        <AboutSection />
        <GallerySection />
        <ServicesSection />
        <PricingSection />
        <OfferSection />
        <TestimonialsSection />
        <FaqSection />
      </main>
      <SiteFooter />
    </>
  );
}
