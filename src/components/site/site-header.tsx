import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowLeft, Menu, Sparkle, X } from "lucide-react";
import { useEffect, useState } from "react";

import { navigation, salon } from "@/content/salon";
import { cn } from "@/lib/utils";
import { Logo } from "./primitives";

function Announcement() {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;
  return (
    <div className="relative flex min-h-11 items-center justify-center gap-3 bg-blush py-1.5 ps-4 pe-12 text-[0.8125rem] sm:text-sm">
      <p className="flex items-center gap-2 font-medium">
        <Sparkle className="hidden size-4 sm:block" strokeWidth={1.5} aria-hidden="true" />
        زیبایی ناخن‌هایت را به ما بسپار
      </p>
      <Link
        to="/booking"
        className="inline-flex h-7 items-center gap-1 rounded-full bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/85"
      >
        مشاوره رایگان
        <ArrowLeft className="size-3" aria-hidden="true" />
      </Link>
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
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: KeyboardEvent) => event.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [menuOpen]);

  useEffect(() => setMenuOpen(false), [pathname]);

  const isActive = (to: string) => (to === "/" ? pathname === "/" : pathname.startsWith(to));

  return (
    <>
      <Announcement />
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/92 backdrop-blur-md">
        <div className="mx-auto flex h-[4.5rem] w-full max-w-[84rem] items-center justify-between gap-3 px-5 sm:px-8 lg:px-14">
          <Link to="/" aria-label={`${salon.name}، خانه`} className="shrink-0">
            <Logo className="text-[0.95rem] sm:text-[1.1rem]" />
          </Link>

          <nav aria-label="منوی اصلی" className="hidden lg:block">
            <ul className="flex items-center gap-6 text-[0.9375rem] font-medium xl:gap-8">
              {navigation.map(({ to, label }) => (
                <li key={to}>
                  <Link
                    to={to}
                    aria-current={isActive(to) ? "page" : undefined}
                    className="relative block py-2 transition-colors after:absolute after:inset-x-[15%] after:bottom-0 after:h-0.5 after:scale-x-0 after:rounded-full after:bg-foreground after:transition-transform after:duration-300 hover:text-rosewood aria-[current=page]:after:scale-x-100"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-1 sm:gap-3">
            <Link
              to="/booking"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-[0.8125rem] font-semibold text-primary-foreground shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:bg-primary/85 sm:h-11 sm:px-6 sm:text-sm"
            >
              رزرو نوبت
              <ArrowLeft className="hidden sm:block sm:size-4" aria-hidden="true" />
            </Link>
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
        </div>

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
              {navigation.map(({ to, label }) => (
                <li key={to} className="border-b last:border-0">
                  <Link
                    to={to}
                    className="block py-3.5 font-display text-2xl"
                    aria-current={isActive(to) ? "page" : undefined}
                  >
                    {label}
                  </Link>
                </li>
              ))}
              <li className="pt-4">
                <Link
                  to="/booking"
                  className="flex h-12 items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-primary-foreground"
                >
                  رزرو نوبت
                  <ArrowLeft className="size-4" aria-hidden="true" />
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </header>
    </>
  );
}
