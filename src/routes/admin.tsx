import { Link, Outlet, createFileRoute, useRouterState } from "@tanstack/react-router";
import { CalendarDays, CalendarRange, Home, Layers, Settings2, ShieldAlert } from "lucide-react";

import { Container } from "@/components/site/primitives";
import { SiteHeader } from "@/components/site/site-header";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getSessionFn } from "@/api";

export const Route = createFileRoute("/admin")({
  loader: async () => ({ session: await getSessionFn() }),
  head: () => ({
    meta: [{ title: "پنل مدیریت | Nail by Solmaz" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: AdminLayout,
});

const tabs = [
  { to: "/admin", label: "نمای کلی", icon: Home, exact: true },
  { to: "/admin/appointments", label: "نوبت‌ها", icon: CalendarDays, exact: false },
  { to: "/admin/calendar", label: "تقویم", icon: CalendarRange, exact: false },
  { to: "/admin/services", label: "خدمات", icon: Layers, exact: false },
  { to: "/admin/hours", label: "ساعات کاری و تنظیمات", icon: Settings2, exact: false },
] as const;

function AdminLayout() {
  const { session } = Route.useLoaderData();
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  if (!session || session.role !== "admin") {
    return (
      <>
        <SiteHeader />
        <main className="py-16">
          <Container className="max-w-lg">
            <div className="rounded-2xl bg-card p-8 text-center shadow-card">
              <ShieldAlert className="mx-auto size-12 text-rosewood" strokeWidth={1.4} aria-hidden="true" />
              <h1 className="mt-3 font-display text-4xl font-medium">دسترسی مدیریت</h1>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">
                این بخش فقط برای مدیر سالن است. اگر مدیر هستید با حساب مدیریت وارد شوید.
              </p>
              <Button asChild className="mt-5">
                <Link to="/account" search={{ redirect: "/admin" }}>
                  ورود به حساب
                </Link>
              </Button>
            </div>
          </Container>
        </main>
      </>
    );
  }

  return (
    <>
      <SiteHeader />
      <main className="bg-blush-soft/40 pb-16">
        <section className="border-b border-border/60 py-7">
          <Container>
            <p className="text-sm font-medium text-rosewood">مدیریت سالن</p>
            <h1 className="mt-1 font-display text-4xl leading-tight font-medium sm:text-5xl">پنل مدیریت</h1>
            <nav aria-label="بخش‌های مدیریت" className="mt-5 flex flex-wrap gap-2">
              {tabs.map(({ to, label, icon: Icon, exact }) => {
                const active = exact ? pathname === to : pathname.startsWith(to);
                return (
                  <Link
                    key={to}
                    to={to}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-colors",
                      active ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground shadow-card hover:text-foreground",
                    )}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                    {label}
                  </Link>
                );
              })}
            </nav>
          </Container>
        </section>
        <Container className="mt-7">
          <Outlet />
        </Container>
      </main>
    </>
  );
}
