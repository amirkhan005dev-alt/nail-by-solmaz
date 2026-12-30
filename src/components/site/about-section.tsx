import { ArrowLeft, Award, Armchair, Gem, Palette } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { images } from "@/content/images";
import { cn } from "@/lib/utils";
import { Container, HandNote } from "./primitives";
import { Reveal } from "./reveal";

const features = [
  { icon: Award, title: "متخصصان باتجربه", text: "دقیق، باحوصله و عاشق جزئیات." },
  { icon: Gem, title: "متریال استاندارد و باکیفیت", text: "انتخاب‌شده برای سلامت ناخن تو." },
  { icon: Armchair, title: "محیط آرام و بهداشتی", text: "فضایی تمیز برای چند ساعت آرامش." },
  { icon: Palette, title: "طراحی متناسب با سلیقه شما", text: "از ساده و کلاسیک تا خاص و جسور." },
];

export function AboutSection() {
  const [expanded, setExpanded] = useState(false);

  return (
    <section
      id="about"
      aria-labelledby="about-title"
      className="relative overflow-hidden lg:min-h-[36rem]"
    >
      <div className="h-72 overflow-hidden sm:h-96 lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[46%]">
        <img
          src={images.interior}
          alt="فضای داخلی سالن با صندلی‌های مخملی صورتی، میزهای سفید و قفسه‌های نورپردازی‌شده لاک"
          width={1400}
          height={948}
          loading="lazy"
          className="size-full object-cover"
        />
      </div>
      <Container className="relative py-10 lg:py-16">
        <Reveal className="lg:ms-auto lg:w-[50%]">
          <p className="text-sm font-medium text-rosewood">چرا سالن ما؟</p>
          <h2
            id="about-title"
            className="mt-1 font-display text-4xl leading-tight font-medium sm:text-5xl"
          >
            فراتر از یک سالن زیبایی
          </h2>
          <p className="mt-3 max-w-[36rem] leading-8 text-muted-foreground">
            ما باور داریم زیبایی در جزئیات نهفته است. در سالن ما، هر مراجعه‌کننده تجربه‌ای اختصاصی
            از آرامش، کیفیت و هنر طراحی ناخن را تجربه می‌کند. هدف ما تنها زیبایی ناخن نیست؛ بلکه
            ساختن حس خوب و اعتمادبه‌نفس در شماست.
          </p>
          <ul className="mt-7 grid gap-x-6 gap-y-6 sm:grid-cols-2">
            {features.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex items-start gap-3.5">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-blush">
                  <Icon className="size-5" strokeWidth={1.4} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-[0.9375rem] font-bold">{title}</h3>
                  <p className="mt-0.5 text-[0.8125rem] leading-6 text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ul>
          <div
            id="about-more"
            inert={!expanded}
            className={cn(
              "grid transition-[grid-template-rows,opacity] duration-500",
              expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
            )}
          >
            <p className="min-h-0 max-w-[36rem] overflow-hidden leading-8 text-muted-foreground">
              <span className="block pt-6">
                پیش از شروع کار، درباره فرم، بلندی و طرح با هم صحبت می‌کنیم تا نتیجه با دست، سبک
                زندگی و سلیقه تو هماهنگ باشد. قیمت را هم همان ابتدا می‌دانی تا با خیال راحت از زمانت
                لذت ببری.
              </span>
            </p>
          </div>
          <Button
            variant="blush"
            className="mt-7"
            aria-expanded={expanded}
            aria-controls="about-more"
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? "نمایش کمتر" : "بیشتر درباره ما بدانید"}
            <ArrowLeft
              className={cn("transition-transform duration-300", expanded && "rotate-90")}
              aria-hidden="true"
            />
          </Button>
        </Reveal>
        <HandNote
          lines={["به خودت", "برس، تو", "لایقشی"]}
          className="absolute top-8 left-14 hidden text-lg xl:block"
        />
      </Container>
    </section>
  );
}
