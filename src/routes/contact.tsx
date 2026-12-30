import { Link, createFileRoute } from "@tanstack/react-router";
import { Clock, MapPin, MessageCircle, Navigation, Phone } from "lucide-react";

import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { Container } from "@/components/site/primitives";
import { Button } from "@/components/ui/button";
import { salon } from "@/content/salon";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "تماس و آدرس | Nail by Solmaz" },
      { name: "description", content: "راه‌های تماس، آدرس و ساعات کاری سالن ناخن سولماز." },
    ],
  }),
  component: ContactPage,
});

const { contact } = salon;

function ContactPage() {
  return (
    <>
      <SiteHeader />
      <main className="pb-16">
        <section className="border-b border-border/60 bg-blush-soft/60 py-10 lg:py-14">
          <Container>
            <p className="text-sm font-medium text-rosewood">ارتباط با ما</p>
            <h1 className="mt-1 font-display text-5xl leading-tight font-medium sm:text-6xl">تماس با سالن</h1>
            <p className="mt-3 max-w-2xl leading-8 text-muted-foreground">
              برای سؤال درباره خدمات، قیمت یا تغییر نوبت با ما در تماس باش. برای دیدن زمان‌های آزاد، رزرو آنلاین را امتحان کن.
            </p>
          </Container>
        </section>

        <Container className="grid gap-5 pt-10 lg:grid-cols-[1.1fr_0.9fr]">
          <ul className="space-y-4">
            <li className="flex items-start gap-4 rounded-2xl bg-card p-5 shadow-card">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-blush">
                <Phone className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-bold">تلفن و پیامک</h2>
                <a href={`tel:${contact.phone}`} className="mt-1 block text-muted-foreground hover:text-foreground">
                  <bdi dir="ltr">{contact.phoneDisplay}</bdi>
                </a>
                <a href={`sms:${contact.mobile}`} className="mt-1 block text-muted-foreground hover:text-foreground">
                  ارسال پیامک
                </a>
              </div>
            </li>
            <li className="flex items-start gap-4 rounded-2xl bg-card p-5 shadow-card">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-blush">
                <Clock className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-bold">ساعات کاری</h2>
                <p className="mt-1 leading-8 text-muted-foreground">
                  {contact.hours.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">ساعات دقیق هر روز در تقویم رزرو نمایش داده می‌شود.</p>
              </div>
            </li>
            <li className="flex items-start gap-4 rounded-2xl bg-card p-5 shadow-card">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-blush">
                <MapPin className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-bold">آدرس</h2>
                <p className="mt-1 leading-7 text-muted-foreground">{contact.address}</p>
                <a
                  href={contact.mapUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold underline decoration-blush-strong underline-offset-8"
                >
                  <Navigation className="size-4" aria-hidden="true" />
                  مسیریابی روی نقشه
                </a>
              </div>
            </li>
          </ul>

          <div className="rounded-2xl bg-card p-6 shadow-card sm:p-8">
            <MessageCircle className="size-7 text-rosewood" aria-hidden="true" />
            <h2 className="mt-3 font-display text-4xl font-medium">نوبتت را آنلاین بگیر</h2>
            <p className="mt-2 leading-8 text-muted-foreground">
              خدمت و ساعت دلخواهت را انتخاب کن و کد پیگیری بگیر. نوبت پس از تأیید سالن قطعی می‌شود.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button asChild>
                <Link to="/booking">رزرو نوبت</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/designs">مشاهده خدمات</Link>
              </Button>
            </div>
            {contact.instagram && (
              <a
                href={`https://www.instagram.com/${contact.instagram}`}
                target="_blank"
                rel="noreferrer"
                className="mt-5 inline-block text-sm text-muted-foreground hover:text-foreground"
              >
                اینستاگرام: {contact.instagram}@
              </a>
            )}
          </div>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
