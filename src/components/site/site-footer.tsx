import { Link } from "@tanstack/react-router";
import { Clock, Instagram, MapPin, MessageCircle, Navigation, Phone, Send } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { legal, navigation, salon, services } from "@/content/salon";
import { Container, HandNote, Logo } from "./primitives";

const { contact } = salon;

const socials = [
  { icon: Instagram, label: "اینستاگرام", href: `https://www.instagram.com/${contact.instagram}` },
  { icon: Send, label: "تلگرام", href: `https://t.me/${contact.telegram}` },
  { icon: MessageCircle, label: "واتساپ", href: `https://wa.me/${contact.whatsapp}` },
];

function LegalDialog({ title, paragraphs }: { title: string; paragraphs: string[] }) {
  return (
    <Dialog>
      <DialogTrigger className="cursor-pointer py-2 transition-colors hover:text-foreground">
        {title}
      </DialogTrigger>
      <DialogContent>
        <DialogTitle className="font-display text-3xl font-medium">{title}</DialogTitle>
        <DialogDescription asChild>
          <div className="space-y-3 text-[0.9375rem] leading-8">
            {paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </DialogDescription>
      </DialogContent>
    </Dialog>
  );
}

const linkClass = "inline-block py-1.5 transition-colors hover:text-foreground";

export function SiteFooter() {
  return (
    <footer id="contact" className="pt-14">
      <Container>
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 pb-12 text-sm text-muted-foreground lg:grid-cols-[1.4fr_0.8fr_0.9fr_1.5fr_auto] lg:gap-x-10">
          <div className="col-span-2 lg:col-span-1">
            <Logo className="text-[1.2rem] text-foreground" />
            <p className="mt-4 max-w-[17rem] leading-7">{salon.tagline}</p>
            <ul className="mt-4 -ms-3 flex text-foreground">
              {socials.map(({ icon: Icon, label, href }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={label}
                    className="grid size-11 place-items-center rounded-full transition-colors hover:bg-blush"
                  >
                    <Icon className="size-5" strokeWidth={1.6} />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <nav aria-labelledby="footer-links">
            <h2 id="footer-links" className="mb-2 font-bold text-foreground">
              لینک‌های سریع
            </h2>
            <ul>
              {navigation.map(({ to, label }) => (
                <li key={to}>
                  <Link to={to} className={linkClass}>
                    {label}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/booking" className={linkClass}>
                  رزرو نوبت
                </Link>
              </li>
            </ul>
          </nav>

          <nav aria-labelledby="footer-services">
            <h2 id="footer-services" className="mb-2 font-bold text-foreground">
              خدمات ما
            </h2>
            <ul>
              {services.map(({ id, title }) => (
                <li key={id}>
                  <a href="/#services" className={linkClass}>
                    {title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <address className="col-span-2 not-italic lg:col-span-1">
            <h2 className="mb-3 font-bold text-foreground">تماس با ما</h2>
            <ul className="space-y-3 leading-7 [&_svg]:mt-1.5 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-foreground [&>li]:flex [&>li]:gap-3">
              <li>
                <MapPin aria-hidden="true" />
                {contact.address}
              </li>
              <li>
                <Phone aria-hidden="true" />
                <a href={`tel:${contact.phone}`} className="hover:text-foreground">
                  <bdi dir="ltr">{contact.phoneDisplay}</bdi>
                </a>
              </li>
              <li>
                <Clock aria-hidden="true" />
                <span>
                  {contact.hours.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </span>
              </li>
              <li>
                <Navigation aria-hidden="true" />
                <a
                  href={contact.mapUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-foreground underline decoration-blush-strong underline-offset-8"
                >
                  مسیریابی روی نقشه
                </a>
              </li>
            </ul>
          </address>

          <HandNote
            lines={["ناخن‌های زیبا،", "روزهای روشن"]}
            className="hidden self-start pt-4 text-lg text-foreground xl:block"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t py-5 text-[0.8125rem] text-muted-foreground">
          <p>تمامی حقوق برای {salon.name} محفوظ است.</p>
          <div className="flex gap-6">
            <LegalDialog {...legal.terms} />
            <LegalDialog {...legal.privacy} />
          </div>
        </div>
      </Container>
    </footer>
  );
}
