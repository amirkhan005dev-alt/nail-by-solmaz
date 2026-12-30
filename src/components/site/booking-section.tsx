import { ArrowLeft, Check, Copy, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { images } from "@/content/images";
import { offer, salon } from "@/content/salon";
import {
  bookableServices,
  buildBookingMessage,
  buildBookingUrl,
  channelHint,
  dayPeriods,
  findService,
  priceLabel,
  upcomingDays,
} from "@/features/booking/booking";
import { useBooking } from "@/features/booking/booking-context";
import { toPersianDigits, toPersianNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Container } from "./primitives";
import { Reveal } from "./reveal";

function ChoiceGroup({
  legend,
  name,
  options,
  value,
  onChange,
  className,
}: {
  legend: string;
  name: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2.5 text-sm font-bold">{legend}</legend>
      <div className={cn("flex flex-wrap gap-2", className)}>
        {options.map((option) => (
          <label key={option.value} className="relative shrink-0 cursor-pointer">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="peer absolute inset-0 size-full cursor-pointer opacity-0"
            />
            <span className="flex min-h-10 items-center rounded-full border border-input px-4 text-[0.8125rem] whitespace-nowrap transition-colors duration-300 peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-hover:border-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function BookingSection() {
  const { serviceId, useOffer, setServiceId, setUseOffer } = useBooking();
  const [days, setDays] = useState<string[]>([]);
  const [day, setDay] = useState("");
  const [period, setPeriod] = useState("");
  const [name, setName] = useState("");
  const [nameMissing, setNameMissing] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState("");
  const messageBox = useRef<HTMLParagraphElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);

  // Days depend on the visitor's own date, so they are filled in after load.
  useEffect(() => setDays(upcomingDays(new Date())), []);

  const service = findService(serviceId);
  const discounted = useOffer && Boolean(service?.priced);

  const message = buildBookingMessage({
    serviceId,
    name,
    useOffer,
    ...(day ? { day } : {}),
    ...(period ? { period } : {}),
  });
  const copied = copiedMessage === message;

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message);
      setCopiedMessage(message);
    } catch {
      // Clipboard access can be refused; select the text so it can be copied by hand.
      if (messageBox.current) window.getSelection()?.selectAllChildren(messageBox.current);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      setNameMissing(true);
      nameInput.current?.focus();
      return;
    }
    setSubmitted(true);
    const url = buildBookingUrl(salon.bookingChannel, message);
    if (url.startsWith("http")) window.open(url, "_blank", "noopener,noreferrer");
    else window.location.href = url;
  }

  return (
    <section
      id="booking"
      aria-labelledby="booking-title"
      className="bg-blush-soft/70 py-14 lg:py-20"
    >
      <Container className="grid items-center gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
        <Reveal>
          <h2
            id="booking-title"
            className="font-display text-5xl leading-[1.1] font-medium text-balance xl:text-6xl"
          >
            وقتشه به ناخن‌هات رسیدگی کنی!
          </h2>
          <p className="mt-3 max-w-[26rem] leading-8 text-muted-foreground">
            طرح دلخواهت را انتخاب کن و نوبت خودت را به‌راحتی رزرو کن.
          </p>
          <img
            src={images.galleryFloral}
            alt="ناخن‌های صورتی و سفید با گل‌های برجسته"
            width={680}
            height={530}
            loading="lazy"
            className="mt-7 hidden aspect-[5/4] w-full max-w-md rounded-2xl object-cover lg:block"
          />
        </Reveal>

        <Reveal className="min-w-0">
          <form
            noValidate
            onSubmit={submit}
            className="space-y-6 rounded-2xl bg-card p-5 shadow-card sm:p-8"
          >
            <ChoiceGroup
              legend="چه خدمتی می‌خواهی؟"
              name="service"
              value={serviceId}
              onChange={setServiceId}
              options={bookableServices.map(({ id, title }) => ({ value: id, label: title }))}
            />
            <ChoiceGroup
              legend="چه روزی برایت بهتر است؟"
              name="day"
              value={day}
              onChange={setDay}
              options={days.map((label) => ({ value: label, label }))}
              className="min-h-10"
            />
            <ChoiceGroup
              legend="چه ساعتی؟"
              name="period"
              value={period}
              onChange={setPeriod}
              options={dayPeriods.map((label) => ({ value: label, label }))}
            />
            <div>
              <label htmlFor="booking-name" className="mb-2.5 block text-sm font-bold">
                نام تو
              </label>
              <input
                ref={nameInput}
                id="booking-name"
                autoComplete="name"
                value={name}
                maxLength={60}
                aria-invalid={nameMissing}
                aria-describedby={nameMissing ? "booking-name-error" : undefined}
                onChange={(event) => {
                  setName(event.target.value);
                  setNameMissing(false);
                }}
                className="h-12 w-full rounded-full border border-input bg-background px-5 text-base aria-invalid:border-destructive"
              />
              {nameMissing && (
                <p id="booking-name-error" role="alert" className="mt-2 text-sm text-destructive">
                  نامت را بنویس تا سالن بداند نوبت برای چه کسی است.
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-5">
              <div aria-live="polite">
                <p className="text-[0.8125rem] text-muted-foreground">{service?.title}</p>
                <p className="font-display text-3xl font-semibold">
                  {service && priceLabel(service, discounted)}
                </p>
                {discounted && (
                  <p className="mt-1 flex items-center gap-1 text-[0.8125rem] font-medium text-rosewood">
                    با {toPersianNumber(offer.percent)}٪ تخفیف اولین مراجعه
                    <button
                      type="button"
                      aria-label="حذف تخفیف"
                      onClick={() => setUseOffer(false)}
                      className="grid size-7 cursor-pointer place-items-center rounded-full hover:bg-blush-soft"
                    >
                      <X className="size-3.5" />
                    </button>
                  </p>
                )}
              </div>
              <Button type="submit" size="lg" className="w-full sm:w-auto">
                رزرو آنلاین نوبت
                <ArrowLeft aria-hidden="true" />
              </Button>
            </div>
            <p className="text-[0.8125rem] leading-6 text-muted-foreground">
              {channelHint[salon.bookingChannel]} نوبت پس از تأیید سالن قطعی می‌شود.
            </p>
            {/* Computers often have no SMS app, so the request is never a dead end. */}
            {submitted && salon.bookingChannel === "sms" && name.trim() && (
              <div role="status" className="rounded-xl bg-blush-soft p-4 sm:p-5">
                <p className="text-sm font-bold">برنامه پیامک باز نشد؟</p>
                <p className="mt-1 text-[0.8125rem] leading-6">
                  این متن را کپی کن و از گوشی خودت برای{" "}
                  {salon.contact.mobile ? (
                    <>
                      شماره{" "}
                      <bdi dir="ltr" className="font-bold whitespace-nowrap">
                        {toPersianDigits(salon.contact.mobile)}
                      </bdi>
                    </>
                  ) : (
                    "سالن"
                  )}{" "}
                  بفرست.
                </p>
                <p
                  ref={messageBox}
                  className="mt-3 text-[0.8125rem] leading-7 break-words whitespace-pre-line text-muted-foreground"
                >
                  {message}
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="mt-3"
                  onClick={copyMessage}
                >
                  {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                  {copied ? "کپی شد" : "کپی متن پیام"}
                </Button>
              </div>
            )}
          </form>
        </Reveal>
      </Container>
    </section>
  );
}
