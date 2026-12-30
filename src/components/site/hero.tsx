"use client";

import { useEffect, useRef } from "react";
import { ArrowLeft, Gem, Heart, Leaf, Play, WandSparkles } from "lucide-react";

import { BookButton } from "./book-button";
import { Container, HandNote } from "./primitives";

const features = [
  { icon: Gem, label: "رعایت کامل بهداشت" },
  { icon: Leaf, label: "استفاده از متریال باکیفیت" },
  { icon: Heart, label: "ناخن‌کارهای حرفه‌ای" },
  { icon: WandSparkles, label: "طراحی اختصاصی و ماندگار" },
];

/** Every frame of hero-scroll.mp4, so scrubbing never waits for video decoding. */
const FRAME_COUNT = 97;
const frameSrc = (index: number) => `/hero-frames/f${String(index + 1).padStart(3, "0")}.webp`;

export function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const posterRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!section || !canvas || !ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const frames: (HTMLImageElement | undefined)[] = new Array(FRAME_COUNT);
    let target = 0;
    let current = 0;
    let drawnKey = "";

    // Draw one frame scaled to fill the hero like object-cover.
    const draw = (index: number) => {
      let frame = frames[index];
      if (!frame) {
        for (let d = 1; d < FRAME_COUNT; d++) {
          frame = frames[index - d] ?? frames[index + d];
          if (frame) break;
        }
      }
      if (!frame) return;
      const cw = canvas.width;
      const ch = canvas.height;
      if (!cw || !ch) return;
      const key = `${index}:${frame.src}:${cw}x${ch}`;
      if (key === drawnKey) return;
      drawnKey = key;
      const scale = Math.max(cw / frame.naturalWidth, ch / frame.naturalHeight);
      const dw = frame.naturalWidth * scale;
      const dh = frame.naturalHeight * scale;
      const dx = (cw - dw) / 2;
      const dy = (ch - dh) / 2;
      ctx.drawImage(frame, dx, dy, dw, dh);
      // First frame is on screen: fade the canvas in over the poster.
      if (canvas.style.opacity !== "1") {
        canvas.style.opacity = "1";
        if (posterRef.current) posterRef.current.style.opacity = "0";
      }
    };

    const resize = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(canvas.clientWidth * ratio));
      const h = Math.max(1, Math.round(canvas.clientHeight * ratio));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        drawnKey = "";
        draw(Math.round(current));
      }
    };

    // Scroll position maps to the whole clip: top of the section is frame 0,
    // the moment the section releases the page is the last frame.
    const readScroll = () => {
      const rect = section.getBoundingClientRect();
      const distance = Math.max(1, section.offsetHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, -rect.top / distance));
      target = progress * (FRAME_COUNT - 1);
    };

    let raf = 0;
    const tick = () => {
      raf = 0;
      const diff = target - current;
      if (Math.abs(diff) <= 0.02) {
        current = target;
      } else {
        current = reduceMotion.matches ? target : current + diff * 0.16;
      }
      draw(Math.round(current));
      if (current !== target) raf = requestAnimationFrame(tick);
    };
    const requestTick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onScroll = () => {
      readScroll();
      requestTick();
    };

    resize();
    readScroll();
    current = target;
    tick();

    // Frame 0 first so the clip appears at once, then the rest with a small
    // number of parallel requests so they do not compete for bandwidth.
    const queue: number[] = [];
    for (let index = 0; index < FRAME_COUNT; index++) queue.push(index);
    let active = 0;
    const loadNext = () => {
      while (active < 6 && queue.length) {
        const index = queue.shift()!;
        active++;
        const img = new Image();
        img.decoding = "async";
        const done = () => {
          active--;
          loadNext();
        };
        img.onload = () => {
          frames[index] = img;
          if (index === Math.round(current)) draw(index);
          done();
        };
        img.onerror = done;
        img.src = frameSrc(index);
      }
    };
    loadNext();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", resize);
    if (document.fonts?.ready) document.fonts.ready.then(resize).catch(() => {});

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", resize);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="home"
      aria-labelledby="hero-title"
      className="relative h-[300svh] bg-linear-to-l from-blush-soft to-background"
    >
      <div className="sticky top-0 h-svh overflow-hidden">
        <div className="absolute inset-0">
          <img
            ref={posterRef}
            src="/hero-poster.webp"
            width={1280}
            height={720}
            alt=""
            aria-hidden="true"
            fetchPriority="high"
            className="absolute inset-0 size-full object-cover transition-opacity duration-300"
          />
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="absolute inset-0 size-full opacity-0 transition-opacity duration-300"
          />
          <div className="absolute inset-0 bg-linear-to-r from-background/95 via-background/55 to-transparent" />
          <HandNote
            lines={["ناخن‌های زیبا،", "حس خوب تو"]}
            className="absolute top-5 right-4 text-sm text-primary-foreground sm:right-8 sm:text-2xl lg:top-10 lg:right-12"
          />
        </div>

        <Container className="relative flex h-full flex-col justify-center pt-10 pb-8 sm:pt-14 lg:py-12">
          <div className="ms-auto w-[56%] lg:w-[46%]">
            <p className="text-[0.8125rem] font-medium text-rosewood sm:text-base">
              زیبایی در نوک انگشتان تو
            </p>
            <h1
              id="hero-title"
              className="mt-2 font-display text-[calc(0.35rem+7.1vw)] leading-[1.08] font-medium sm:text-[3.4rem] sm:leading-[1.02] md:text-[4rem] lg:text-7xl xl:text-[5.6rem]"
            >
              زیبایی دستانت،
              <br />
              با ظرافتی ماندگار
            </h1>
            <p className="mt-3 max-w-[30rem] text-[0.8125rem] leading-6 text-muted-foreground sm:mt-4 sm:text-base sm:leading-8 xl:text-lg xl:leading-9">
              تجربه‌ای متفاوت از کاشت و طراحی ناخن با جدیدترین متدها، متریال باکیفیت و هنرمندی
              متخصصان ما.
            </p>
            <div className="mt-5 flex flex-col items-start gap-x-6 gap-y-3 sm:mt-6 sm:flex-row sm:flex-wrap sm:items-center sm:gap-y-4">
              <BookButton>
                رزرو نوبت
                <ArrowLeft aria-hidden="true" />
              </BookButton>
              <a
                href="#gallery"
                className="group inline-flex items-center gap-2.5 text-[0.8125rem] font-semibold sm:gap-3 sm:text-sm"
              >
                <span className="grid size-11 shrink-0 sm:size-12 place-items-center rounded-full border border-foreground/70 transition-colors duration-300 group-hover:bg-foreground group-hover:text-background">
                  <Play className="size-4 rotate-180 fill-current" aria-hidden="true" />
                </span>
                مشاهده نمونه‌کارها
              </a>
            </div>
          </div>
          <ul className="mt-10 grid grid-cols-4 gap-x-2 sm:gap-x-4 lg:ms-auto lg:mt-12 lg:w-[46%]">
            {features.map(({ icon: Icon, label }) => (
              <li key={label} className="flex flex-col items-center gap-2 text-center">
                <Icon className="size-6" strokeWidth={1.3} aria-hidden="true" />
                <span className="max-w-[8.5rem] text-[0.6875rem] leading-5 font-medium text-balance sm:text-[0.8125rem] sm:leading-6">
                  {label}
                </span>
              </li>
            ))}
          </ul>
        </Container>
      </div>
    </section>
  );
}
