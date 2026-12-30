import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogOverlay, DialogPortal } from "@/components/ui/dialog";
import { gallery, moreGallery } from "@/content/salon";
import { toPersianNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Container, SectionHeading } from "./primitives";
import { Reveal } from "./reveal";

const roundButton =
  "grid size-12 cursor-pointer place-items-center rounded-full bg-background text-foreground transition-colors hover:bg-blush";

export function GallerySection() {
  const [showAll, setShowAll] = useState(false);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const items = showAll ? [...gallery, ...moreGallery] : gallery;
  const current = openIndex === null ? undefined : items[openIndex];

  function step(offset: number) {
    setOpenIndex((index) =>
      index === null ? null : (index + offset + items.length) % items.length,
    );
  }

  return (
    <section id="gallery" aria-labelledby="gallery-title" className="py-14 lg:py-16">
      <Container>
        <Reveal>
          <SectionHeading
            id="gallery-title"
            eyebrow="منتخب آثار ما"
            title="هر ناخن، یک اثر هنری"
            action={
              <Button
                variant="ghost"
                className="group -me-4 h-11 px-4 hover:bg-blush-soft"
                aria-expanded={showAll}
                aria-controls="gallery-grid"
                onClick={() => setShowAll((value) => !value)}
              >
                {showAll ? "نمایش کمتر" : "مشاهده همه نمونه‌کارها"}
                <ArrowLeft
                  className={cn("transition-transform duration-300", showAll && "rotate-90")}
                  aria-hidden="true"
                />
              </Button>
            }
          />
        </Reveal>
        <Reveal className="mt-7">
          <ul
            id="gallery-grid"
            className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 xl:grid-cols-6 xl:gap-4"
          >
            {items.map((item, index) => (
              <li
                key={item.title}
                className={cn(index >= gallery.length && "animate-in duration-700 fade-in")}
              >
                <button
                  type="button"
                  aria-label={`نمایش بزرگ ${item.title}`}
                  onClick={() => setOpenIndex(index)}
                  className="group block aspect-[5/4] w-full cursor-zoom-in overflow-hidden rounded-xl"
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    width={680}
                    height={530}
                    loading="lazy"
                    className="size-full object-cover transition-transform duration-700 group-hover:scale-108"
                  />
                </button>
              </li>
            ))}
          </ul>
        </Reveal>
      </Container>

      <Dialog open={current !== undefined} onOpenChange={(open) => !open && setOpenIndex(null)}>
        {current && openIndex !== null && (
          <DialogPortal>
            <DialogOverlay className="bg-foreground/80" />
            <DialogPrimitive.Content
              aria-describedby={undefined}
              onKeyDown={(event) => {
                if (event.key === "ArrowLeft") step(1);
                if (event.key === "ArrowRight") step(-1);
              }}
              className="fixed inset-0 z-50 m-auto flex h-fit w-[calc(100%_-_2rem)] max-w-3xl flex-col items-center gap-4 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
            >
              <img
                key={current.image}
                src={current.image}
                alt={current.title}
                className="max-h-[70vh] w-full animate-in rounded-2xl object-cover duration-500 fade-in"
              />
              <div className="flex w-full items-center justify-between gap-3">
                <button
                  type="button"
                  aria-label="تصویر قبلی"
                  onClick={() => step(-1)}
                  className={roundButton}
                >
                  <ArrowRight className="size-5" />
                </button>
                <div className="min-w-0 text-center text-background">
                  <DialogPrimitive.Title className="font-display text-2xl">
                    {current.title}
                  </DialogPrimitive.Title>
                  <p className="text-sm opacity-80">
                    {toPersianNumber(openIndex + 1)} از {toPersianNumber(items.length)}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="تصویر بعدی"
                  onClick={() => step(1)}
                  className={roundButton}
                >
                  <ArrowLeft className="size-5" />
                </button>
              </div>
              <DialogPrimitive.Close
                aria-label="بستن"
                className={cn(roundButton, "absolute top-3 left-3 size-11")}
              >
                <X className="size-5" />
              </DialogPrimitive.Close>
            </DialogPrimitive.Content>
          </DialogPortal>
        )}
      </Dialog>
    </section>
  );
}
