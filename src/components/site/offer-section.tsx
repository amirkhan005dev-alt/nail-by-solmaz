import { ArrowLeft } from "lucide-react";

import { images } from "@/content/images";
import { offer } from "@/content/salon";
import { toPersianNumber } from "@/lib/format";
import { BookButton } from "./book-button";
import { Container, HandNote } from "./primitives";
import { Reveal } from "./reveal";

export function OfferSection() {
  return (
    <section aria-labelledby="offer-title" className="relative overflow-hidden bg-blush">
      <img
        src={images.offer}
        alt=""
        width={1920}
        height={672}
        loading="lazy"
        className="h-48 w-full object-cover object-right lg:photo-melt-sides lg:absolute lg:inset-y-0 lg:right-0 lg:h-full lg:w-auto lg:max-w-none xl:right-[5%]"
      />
      <Container className="relative py-9 lg:flex lg:min-h-[21rem] lg:items-center lg:py-12">
        <HandNote
          lines={["جزئیات کوچک،", "شادی بزرگ"]}
          className="absolute right-[42%] hidden text-2xl xl:block"
        />
        <Reveal className="lg:ms-auto lg:w-[42%]">
          <p className="text-sm font-semibold">{offer.eyebrow}</p>
          <h2
            id="offer-title"
            className="mt-1 font-display text-4xl leading-tight font-medium sm:text-5xl"
          >
            {offer.title}
          </h2>
          <p className="mt-2 max-w-[28rem] leading-8">
            <strong className="font-bold">{toPersianNumber(offer.percent)}٪ تخفیف؛ </strong>
            {offer.description}
          </p>
          <BookButton withOffer className="mt-5">
            استفاده از تخفیف
            <ArrowLeft aria-hidden="true" />
          </BookButton>
        </Reveal>
      </Container>
    </section>
  );
}
