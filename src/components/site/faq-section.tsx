import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { faqs, salon } from "@/content/salon";
import { Container } from "./primitives";
import { Reveal } from "./reveal";

export function FaqSection() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="pt-4 pb-16 lg:pt-8 lg:pb-24">
      <Container className="grid gap-6 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
        <Reveal>
          <h2
            id="faq-title"
            className="font-display text-4xl leading-tight font-medium sm:text-5xl"
          >
            پرسش‌های متداول
          </h2>
          <p className="mt-2 max-w-[22rem] leading-8 text-muted-foreground">
            جواب سؤالت اینجا نبود؟ با سالن تماس بگیر:{" "}
            <a
              href={`tel:${salon.contact.phone}`}
              className="font-semibold whitespace-nowrap text-foreground underline decoration-blush-strong underline-offset-8"
            >
              <bdi dir="ltr">{salon.contact.phoneDisplay}</bdi>
            </a>
          </p>
        </Reveal>
        <Reveal>
          <Accordion type="single" collapsible className="border-t">
            {faqs.map((item) => (
              <AccordionItem key={item.question} value={item.question}>
                <AccordionTrigger className="gap-4 py-5 text-base font-semibold hover:text-rosewood">
                  {item.question}
                </AccordionTrigger>
                <AccordionContent className="max-w-[42rem] pb-6 text-[0.9375rem] leading-8 text-muted-foreground">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </Container>
    </section>
  );
}
