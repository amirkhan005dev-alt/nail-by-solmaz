import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { LogOut, ShieldCheck, UserRound } from "lucide-react";

import { AuthForm } from "@/components/booking/auth-form";
import { Container } from "@/components/site/primitives";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { Button } from "@/components/ui/button";
import { toPersianDigits } from "@/lib/format";
import { getSessionFn, logoutFn } from "@/api";

export const Route = createFileRoute("/account")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => ({
    ...(typeof search["redirect"] === "string" && search["redirect"].startsWith("/") ? { redirect: search["redirect"] } : {}),
  }),
  loader: async () => ({ session: await getSessionFn() }),
  head: () => ({
    meta: [{ title: "حساب کاربری | Nail by Solmaz" }],
  }),
  component: AccountPage,
});

function AccountPage() {
  const { session } = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = useNavigate();

  async function onSuccess() {
    const target = search.redirect ?? "/my-appointments";
    await navigate({ to: target });
  }

  async function logout() {
    await logoutFn();
    await navigate({ to: "/" });
  }

  return (
    <>
      <SiteHeader />
      <main className="bg-blush-soft/40 py-12 lg:py-16">
        <Container className="max-w-lg">
          {session ? (
            <div className="rounded-2xl bg-card p-6 text-center shadow-card sm:p-8">
              <span className="mx-auto grid size-16 place-items-center rounded-full bg-blush">
                <UserRound className="size-7" aria-hidden="true" />
              </span>
              <h1 className="mt-3 font-display text-4xl font-medium">{session.name}</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                <bdi dir="ltr">{toPersianDigits(session.phone)}</bdi>
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button asChild>
                  <Link to="/my-appointments">نوبت‌های من</Link>
                </Button>
                {session.role === "admin" && (
                  <Button asChild variant="blush">
                    <Link to="/admin">
                      <ShieldCheck aria-hidden="true" />
                      پنل مدیریت
                    </Link>
                  </Button>
                )}
                <Button variant="outline" onClick={() => void logout()}>
                  <LogOut aria-hidden="true" />
                  خروج
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-5 text-center">
                <h1 className="font-display text-4xl font-medium sm:text-5xl">حساب کاربری</h1>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">
                  با شماره موبایل و رمز عبور وارد شو یا حساب بساز تا نوبت‌هایت را مدیریت کنی.
                </p>
              </div>
              <AuthForm onSuccess={() => void onSuccess()} />
              <p className="mt-4 text-center text-xs leading-6 text-muted-foreground">
                ورود با کد یک‌بارمصرف فقط وقتی فعال می‌شود که سرویس پیامک متصل باشد. در حال حاضر ورود با رمز عبور انجام می‌شود.
              </p>
            </>
          )}
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
