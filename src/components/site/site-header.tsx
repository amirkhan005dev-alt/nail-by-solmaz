import { ArrowLeft, Menu, Sparkle, X } from "lucide-react";
import { useEffect, useState } from "react";

import { navigation, salon } from "@/content/salon";
import { cn } from "@/lib/utils";
import { BookButton } from "./book-button";
import { Container, Logo } from "./primitives";
import { SearchDialog } from "./search-dialog";

function useActiveSection() {
  const [active, setActive] = useState<string>("home");
  useEffect(() => {
    const observer = new IntersectionObserver(
      (sections) => {
        for (const section of sections) if (section.isIntersecting) setActive(section.target.id);
      },
      { rootMargin: "-35% 0px -60% 0px" },
    );
    for (const { id } of navigation) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, []);
  return active;
}

function Announcement() {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;
  return (
    <div className="relative flex min-h-11 items-center justify-center gap-3 bg-blush py-1.5 ps-4 pe-12 text-[0.8125rem] sm:text-sm">
      <p className="flex items-center gap-2 font-medium">
        <Sparkle className="hidden size-4 sm:block" strokeWidth={1.5} aria-hidden="true" />
        زیبایی ناخن‌هایت را به ما بسپار
      </p>
      <BookButton size="xs" serviceId="consultation" className="h-7 px-3.5">
        مشاوره رایگان
        <ArrowLeft aria-hidden="true" />
      </BookButton>
      <button
        type="button"
        aria-label="بستن نوار پیام"
        onClick={() => setVisible(false)}
        className="absolute end-1 grid size-10 cursor-pointer place-items-center rounded-full transition-colors hover:bg-blush-strong"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}

export function SiteHeader() {
  const active = useActiveSection();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: KeyboardEvent) => event.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [menuOpen]);

  return (
    <>
      <Announcement />
      <header className="sticky top-0 z-40 bg-background/92 backdrop-blur-md">
        <Container className="flex h-[4.5rem] items-center justify-between gap-3">
          <a href="#home" aria-label={`${salon.name}، خانه`} className="shrink-0">
            <Logo className="text-[0.95rem] sm:text-[1.1rem]" />
          </a>

          <nav aria-label="منوی اصلی" className="hidden lg:block">
            <ul className="flex items-center gap-7 text-[0.9375rem] font-medium xl:gap-9">
              {navigation.map(({ id, label }) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    aria-current={active === id ? "location" : undefined}
                    className="relative block py-2 transition-colors after:absolute after:inset-x-[15%] after:bottom-0 after:h-0.5 after:scale-x-0 after:rounded-full after:bg-foreground after:transition-transform after:duration-300 hover:text-rosewood aria-[current]:after:scale-x-100"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-1 sm:gap-3">
            <SearchDialog />
            <BookButton size="sm" className="px-4 sm:h-11 sm:px-6">
              رزرو نوبت
              <ArrowLeft className="hidden sm:block" aria-hidden="true" />
            </BookButton>
            <button
              type="button"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? "بستن منو" : "باز کردن منو"}
              onClick={() => setMenuOpen((open) => !open)}
              className="-me-2 grid size-11 cursor-pointer place-items-center rounded-full lg:hidden"
            >
              {menuOpen ? <X className="size-6" /> : <Menu className="size-6" />}
            </button>
          </div>
        </Container>

        <div
          id="mobile-menu"
          inert={!menuOpen}
          className={cn(
            "absolute inset-x-0 top-full grid overflow-hidden bg-background shadow-lift transition-[grid-template-rows,opacity] duration-400 lg:hidden",
            menuOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
          )}
        >
          <nav aria-label="منوی موبایل" className="min-h-0 overflow-hidden">
            <ul className="px-5 pt-1 pb-6 sm:px-8">
              {navigation.map(({ id, label }) => (
                <li key={id} className="border-b last:border-0">
                  <a
                    href={`#${id}`}
                    onClick={() => setMenuOpen(false)}
                    className="block py-3.5 font-display text-2xl"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
    </>
  );
}
