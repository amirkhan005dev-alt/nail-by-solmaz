import { ArrowLeft, ArrowRight, Star } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { testimonials } from "@/content/salon";
import { toPersianNumber } from "@/lib/format";
import { Container, SectionHeading } from "./primitives";
import { Reveal } from "./reveal";

const arrowButton =
  "grid size-11 cursor-pointer place-items-center rounded-full bg-card shadow-card transition-colors hover:bg-blush disabled:cursor-default disabled:opacity-40 disabled:hover:bg-card";

export function TestimonialsSection() {
  const track = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  function updateEdge() {
    const element = track.current;
    if (!element) return;
    // scrollLeft is negative in right-to-left scrollers.
    const position = Math.abs(element.scrollLeft);
    setEdge({
      start: position < 8,
      end: position > element.scrollWidth - element.clientWidth - 8,
    });
  }

  useEffect(() => {
    updateEdge();
    window.addEventListener("resize", updateEdge);
    return () => window.removeEventListener("resize", updateEdge);
  }, []);

  function move(direction: 1 | -1) {
    const element = track.current;
    const card = element?.firstElementChild;
    if (!element || !card) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollBy({
      left: -direction * (card.clientWidth + 20),
      behavior: reduced ? "auto" : "smooth",
    });
  }

  return (
    <section aria-labelledby="reviews-title" className="py-14 lg:py-16">
      <Container>
        <Reveal>
          <SectionHeading
            id="reviews-title"
            eyebrow="تجربه واقعی مشتریان"
            title="رضایت شما، افتخار ماست"
            action={
              <div className="flex gap-2">
                <button
                  type="button"
                  aria-label="نظرات قبلی"
                  disabled={edge.start}
                  onClick={() => move(-1)}
                  className={arrowButton}
                >
                  <ArrowRight className="size-5" strokeWidth={1.6} />
                </button>
                <button
                  type="button"
                  aria-label="نظرات بعدی"
                  disabled={edge.end}
                  onClick={() => move(1)}
                  className={arrowButton}
                >
                  <ArrowLeft className="size-5" strokeWidth={1.6} />
                </button>
              </div>
            }
          />
        </Reveal>
        <Reveal className="mt-5">
          <ul
            ref={track}
            onScroll={updateEdge}
            className="no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 pt-2 pb-8"
          >
            {testimonials.map((review) => (
              <li
                key={review.name}
                className="flex shrink-0 basis-[88%] snap-start flex-col rounded-2xl bg-card p-6 shadow-card sm:basis-[calc((100%_-_1.25rem)/2)] lg:basis-[calc((100%_-_2.5rem)/3)]"
              >
                <blockquote className="flex-1 leading-8">«{review.text}»</blockquote>
                <div className="mt-5 flex items-center gap-3">
                  <img
                    src={review.avatar}
                    alt=""
                    width={112}
                    height={112}
                    loading="lazy"
                    className="size-12 shrink-0 rounded-full object-cover"
                  />
                  <p className="min-w-0 flex-1 truncate text-sm font-bold">{review.name}</p>
                  <p
                    role="img"
                    aria-label={`${toPersianNumber(review.rating)} از ۵ ستاره`}
                    className="flex shrink-0 gap-0.5"
                  >
                    {Array.from({ length: review.rating }, (_, index) => (
                      <Star key={index} className="size-4 fill-star text-star" />
                    ))}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Reveal>
      </Container>
    </section>
  );
}
