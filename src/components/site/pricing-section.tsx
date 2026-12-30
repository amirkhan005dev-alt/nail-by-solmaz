import { Clock } from "lucide-react";

import { priceList } from "@/content/salon";
import { formatToman } from "@/lib/format";
import { BookButton } from "./book-button";
import { Container, SectionHeading } from "./primitives";
import { Reveal } from "./reveal";

export function PricingSection() {
  return (
    <section
      id="pricing"
      aria-labelledby="pricing-title"
      className="bg-blush-soft/70 py-14 lg:py-20"
    >
      <Container>
        <Reveal>
          <SectionHeading
            id="pricing-title"
            title="زیبایی با قیمت شفاف"
            description="خدمات حرفه‌ای، با تعرفه مشخص و بدون هزینه پنهان"
          />
        </Reveal>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {priceList.map((item, index) => (
            <Reveal key={item.id} delay={(index % 3) * 90} className="h-full">
              <article className="group relative grid h-full grid-cols-[7.5rem_minmax(0,1fr)] overflow-hidden rounded-2xl bg-card shadow-card transition-all duration-500 hover:-translate-y-1 hover:shadow-lift sm:flex sm:flex-col">
                <div className="relative overflow-hidden sm:aspect-[16/9]">
                  <img
                    src={item.image}
                    alt={item.title}
                    width={680}
                    height={530}
                    loading="lazy"
                    className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
                <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-6">
                  {item.popular && (
                    <p className="mb-2 w-fit rounded-full bg-blush px-3 py-1 text-xs font-semibold sm:absolute sm:top-4 sm:right-4 sm:mb-0">
                      محبوب‌ترین خدمت
                    </p>
                  )}
                  <h3 className="text-base font-bold sm:text-lg">{item.title}</h3>
                  <p className="mt-1 text-[0.8125rem] leading-6 text-muted-foreground sm:text-sm sm:leading-7">
                    {item.description}
                  </p>
                  <p className="mt-2 flex items-center gap-1.5 text-[0.8125rem] text-muted-foreground">
                    <Clock className="size-4" strokeWidth={1.5} aria-hidden="true" />
                    <span className="sr-only">مدت زمان: </span>
                    {item.duration}
                  </p>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-3 pt-4">
                    <p className="font-display text-2xl leading-none font-semibold whitespace-nowrap sm:text-3xl">
                      {item.startsFrom && (
                        <span className="text-lg font-normal text-muted-foreground">از </span>
                      )}
                      {formatToman(item.price)}
                    </p>
                    <BookButton
                      size="sm"
                      variant={item.popular ? "default" : "outline"}
                      serviceId={item.id}
                    >
                      رزرو این خدمت
                    </BookButton>
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
