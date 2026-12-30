import {
  ArrowLeft,
  Brush,
  Check,
  Flower2,
  Hand,
  Layers2,
  RefreshCw,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { services, type SalonService, type ServiceIcon } from "@/content/salon";
import { findService, priceLabel } from "@/features/booking/booking";
import { BookButton } from "./book-button";
import { Container, SectionHeading } from "./primitives";
import { Reveal } from "./reveal";

const icons: Record<ServiceIcon, LucideIcon> = {
  extension: Hand,
  refill: RefreshCw,
  polish: Sparkles,
  art: Brush,
  laminate: Layers2,
  spa: Flower2,
};

export function ServicesSection() {
  const [selected, setSelected] = useState<SalonService | null>(null);
  const [open, setOpen] = useState(false);
  const bookable = selected ? findService(selected.bookingId) : undefined;

  return (
    <section id="services" aria-labelledby="services-title" className="py-14 lg:py-16">
      <Container>
        <Reveal>
          <SectionHeading
            id="services-title"
            eyebrow="خدمات تخصصی ما"
            title="زیبایی را به دستانت هدیه بده"
            action={
              <a
                href="#pricing"
                className="group inline-flex items-center gap-2 py-2 text-sm font-semibold"
              >
                مشاهده همه تعرفه‌ها
                <ArrowLeft
                  className="size-4 transition-transform group-hover:-translate-x-1"
                  aria-hidden="true"
                />
              </a>
            }
          />
        </Reveal>

        <Reveal className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 xl:grid-cols-6 xl:gap-4">
          {services.map((service) => {
            const Icon = icons[service.icon];
            return (
              <article
                key={service.id}
                className="group relative flex flex-col overflow-hidden rounded-xl bg-card shadow-card transition-all duration-500 hover:-translate-y-1 hover:shadow-lift"
              >
                <div className="aspect-[4/3] overflow-hidden">
                  <img
                    src={service.image}
                    alt={service.imageAlt}
                    width={680}
                    height={530}
                    loading="lazy"
                    className="size-full object-cover transition-transform duration-700 group-hover:scale-106"
                  />
                </div>
                <div className="relative -mt-3 flex flex-1 flex-col rounded-t-xl bg-card px-4 pt-4 pb-4">
                  <Icon className="size-6 text-rosewood" strokeWidth={1.3} aria-hidden="true" />
                  <h3 className="mt-2.5 text-[0.9375rem] font-bold">{service.title}</h3>
                  <p className="mt-1 text-[0.8125rem] leading-6 text-muted-foreground">
                    {service.description}
                  </p>
                  <button
                    type="button"
                    aria-label={`مشاهده جزئیات ${service.title}`}
                    onClick={() => {
                      setSelected(service);
                      setOpen(true);
                    }}
                    className="mt-auto inline-flex cursor-pointer items-center gap-1.5 pt-3 text-start text-[0.8125rem] font-semibold text-rosewood transition-all duration-300 after:absolute after:-top-40 after:right-0 after:bottom-0 after:left-0 can-hover:translate-y-1.5 can-hover:opacity-0 can-hover:group-focus-within:translate-y-0 can-hover:group-focus-within:opacity-100 can-hover:group-hover:translate-y-0 can-hover:group-hover:opacity-100"
                  >
                    مشاهده جزئیات
                    <ArrowLeft className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </Reveal>
      </Container>

      <Dialog open={open} onOpenChange={setOpen}>
        {selected && (
          <DialogContent
            className="max-w-3xl gap-0 overflow-hidden p-0 sm:grid-cols-2"
            onCloseAutoFocus={(event) => event.preventDefault()}
          >
            <img
              src={selected.image}
              alt={selected.imageAlt}
              className="h-52 w-full object-cover sm:h-full"
            />
            <div className="p-6 sm:p-8 sm:pt-14">
              <DialogTitle className="font-display text-4xl font-medium">
                {selected.title}
              </DialogTitle>
              <DialogDescription className="mt-2 text-[0.9375rem] leading-7">
                {selected.description}
              </DialogDescription>
              <ul className="mt-4 space-y-2 text-sm">
                {selected.details.map((detail) => (
                  <li key={detail} className="flex items-center gap-2">
                    <Check className="size-4 shrink-0 text-rosewood" aria-hidden="true" />
                    {detail}
                  </li>
                ))}
              </ul>
              {bookable && (
                <p className="mt-5 text-sm">
                  تعرفه: <strong>{priceLabel(bookable, false)}</strong>
                </p>
              )}
              <BookButton
                className="mt-5"
                serviceId={selected.bookingId}
                onBook={() => setOpen(false)}
              >
                رزرو این خدمت
                <ArrowLeft aria-hidden="true" />
              </BookButton>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
}
