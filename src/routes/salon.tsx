import { createFileRoute } from "@tanstack/react-router";

import { AboutSection } from "@/components/site/about-section";
import { GallerySection } from "@/components/site/gallery-section";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { TestimonialsSection } from "@/components/site/testimonials-section";
import { Container } from "@/components/site/primitives";
import { salon } from "@/content/salon";

export const Route = createFileRoute("/salon")({
  head: () => ({
    meta: [
      { title: "درباره سالن | Nail by Solmaz" },
      { name: "description", content: salon.tagline },
    ],
  }),
  component: SalonPage,
});

function SalonPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="border-b border-border/60 bg-blush-soft/60 py-10 lg:py-14">
          <Container>
            <p className="text-sm font-medium text-rosewood">درباره ما</p>
            <h1 className="mt-1 font-display text-5xl leading-tight font-medium sm:text-6xl">{salon.name}</h1>
            <p className="mt-3 max-w-2xl leading-8 text-muted-foreground">{salon.tagline}</p>
          </Container>
        </section>
        <AboutSection />
        <GallerySection />
        <TestimonialsSection />
      </main>
      <SiteFooter />
    </>
  );
}
