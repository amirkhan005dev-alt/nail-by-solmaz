import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, Check, Clock, Search, SlidersHorizontal, Sparkles, X } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { Container } from "@/components/site/primitives";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { Service } from "@/features/booking/types";
import { listServicesFn } from "@/api";
import { formatDurationFa } from "@/lib/datetime";
import { formatToman, normalizePersian } from "@/lib/format";
import { cn } from "@/lib/utils";

type PriceBand = "all" | "under300" | "mid" | "over600";
type SortKey = "recommended" | "popular" | "price-asc" | "price-desc" | "duration";

export const Route = createFileRoute("/designs")({
  validateSearch: (search: Record<string, unknown>): { q?: string; category?: string } => ({
    ...(typeof search["q"] === "string" && search["q"] ? { q: search["q"] } : {}),
    ...(typeof search["category"] === "string" && search["category"] ? { category: search["category"] } : {}),
  }),
  loader: async () => listServicesFn(),
  head: () => ({
    meta: [
      { title: "طراحی و خدمات ناخن | Nail by Solmaz" },
      { name: "description", content: "جستجو و فیلتر خدمات ناخن بر اساس دسته‌بندی، قیمت و محبوبیت؛ با مدت زمان و تعرفه شفاف." },
    ],
  }),
  component: DesignsPage,
});

function priceText(service: Service): string {
  if (service.price === 0) return "رایگان";
  return `${service.startsFrom ? "از " : ""}${formatToman(service.price)}`;
}

function inPriceBand(price: number, band: PriceBand): boolean {
  if (band === "all") return true;
  if (band === "under300") return price < 300_000;
  if (band === "mid") return price >= 300_000 && price <= 600_000;
  return price > 600_000;
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex h-8 cursor-pointer items-center rounded-full px-3.5 text-[0.78rem] font-semibold transition-all duration-200",
        active
          ? "bg-primary text-primary-foreground shadow-sm"
          : "bg-blush-soft/80 text-foreground/75 hover:bg-blush hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function DesignsPage() {
  const { services, categories } = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [query, setQuery] = useState(search.q ?? "");
  const [category, setCategory] = useState(search.category ?? "all");
  const [band, setBand] = useState<PriceBand>("all");
  const [sort, setSort] = useState<SortKey>("recommended");
  const [selected, setSelected] = useState<Service | null>(null);

  const hasActiveFilters = query.trim() !== "" || category !== "all" || band !== "all" || sort !== "recommended";

  function resetFilters() {
    setQuery("");
    setCategory("all");
    setBand("all");
    setSort("recommended");
    void navigate({ search: {} });
  }

  const visible = useMemo(() => {
    const needle = normalizePersian(query);
    const list = services.filter((service) => {
      if (category !== "all" && service.categoryId !== category) return false;
      if (!inPriceBand(service.price, band)) return false;
      if (needle && !normalizePersian(`${service.title} ${service.description} ${service.categoryTitle}`).includes(needle))
        return false;
      return true;
    });
    const sorted = [...list];
    if (sort === "popular") sorted.sort((a, b) => Number(b.popular) - Number(a.popular) || b.price - a.price);
    else if (sort === "price-asc") sorted.sort((a, b) => a.price - b.price);
    else if (sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
    else if (sort === "duration") sorted.sort((a, b) => a.durationMin - b.durationMin);
    else sorted.sort((a, b) => Number(b.popular) - Number(a.popular) || a.sortOrder - b.sortOrder);
    return sorted;
  }, [services, query, category, band, sort]);

  const popular = useMemo(() => services.filter((service) => service.popular), [services]);

  return (
    <>
      <SiteHeader />
      <main className="pb-16">
        <section className="border-b border-border/60 bg-blush-soft/60 py-10 lg:py-14">
          <Container>
            <p className="text-sm font-medium text-rosewood">کشف خدمات</p>
            <h1 className="mt-1 font-display text-5xl leading-tight font-medium sm:text-6xl">طراحی ناخن</h1>
            <p className="mt-3 max-w-2xl leading-8 text-muted-foreground">
              بین خدمات سالن جستجو کن، با دسته‌بندی و قیمت فیلتر کن و همان‌جا نوبتت را رزرو کن.
            </p>

            <div className="mt-7 rounded-3xl bg-card p-3 shadow-card ring-1 ring-border/60 sm:p-4">
              <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
                <form
                  className="relative min-w-0 flex-1"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void navigate({ search: { ...(query ? { q: query } : {}), ...(category !== "all" ? { category } : {}) } });
                  }}
                >
                  <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    aria-label="جستجوی خدمات"
                    placeholder="مثلاً کاشت، ژلیش، ترمیم…"
                    className="h-11 w-full rounded-full border border-input bg-background ps-10 pe-4 text-sm placeholder:text-muted-foreground sm:text-base"
                  />
                </form>
                <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
                  <label className="sr-only" htmlFor="designs-price">
                    فیلتر قیمت
                  </label>
                  <select
                    id="designs-price"
                    value={band}
                    onChange={(event) => setBand(event.target.value as PriceBand)}
                    className="h-11 w-full min-w-0 cursor-pointer truncate rounded-full border border-input bg-background px-3.5 text-[0.8125rem] sm:w-auto sm:px-4 sm:text-sm"
                  >
                    <option value="all">همه قیمت‌ها</option>
                    <option value="under300">کمتر از ۳۰۰ هزار تومان</option>
                    <option value="mid">۳۰۰ تا ۶۰۰ هزار تومان</option>
                    <option value="over600">بیشتر از ۶۰۰ هزار تومان</option>
                  </select>
                  <label className="sr-only" htmlFor="designs-sort">
                    مرتب‌سازی
                  </label>
                  <select
                    id="designs-sort"
                    value={sort}
                    onChange={(event) => setSort(event.target.value as SortKey)}
                    className="h-11 w-full min-w-0 cursor-pointer truncate rounded-full border border-input bg-background px-3.5 text-[0.8125rem] sm:w-auto sm:px-4 sm:text-sm"
                  >
                    <option value="recommended">پیشنهاد سالن</option>
                    <option value="popular">محبوب‌ترین</option>
                    <option value="price-asc">ارزان‌ترین</option>
                    <option value="price-desc">گران‌ترین</option>
                    <option value="duration">کوتاه‌ترین مدت</option>
                  </select>
                </div>
              </div>

              <div className="my-3 h-px bg-border/70" />

              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="فیلتر دسته‌بندی">
                <span className="me-1 hidden items-center gap-1.5 text-xs font-semibold text-muted-foreground sm:inline-flex">
                  <SlidersHorizontal className="size-3.5" aria-hidden="true" />
                  دسته‌بندی
                </span>
                <FilterChip
                  active={category === "all"}
                  onClick={() => {
                    setCategory("all");
                    void navigate({ search: { ...(query ? { q: query } : {}) } });
                  }}
                >
                  همه
                </FilterChip>
                {categories.map((item) => (
                  <FilterChip
                    key={item.id}
                    active={category === item.id}
                    onClick={() => {
                      setCategory(item.id);
                      void navigate({ search: { ...(query ? { q: query } : {}), category: item.id } });
                    }}
                  >
                    {item.title}
                  </FilterChip>
                ))}
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="ms-auto inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-rosewood transition-colors hover:bg-blush-soft"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                    پاک کردن فیلترها
                  </button>
                )}
              </div>
            </div>
          </Container>
        </section>

        {popular.length > 0 && !query && category === "all" && band === "all" && (
          <section className="pt-10">
            <Container>
              <h2 className="flex items-center gap-2 font-display text-3xl font-medium">
                <Sparkles className="size-5 text-rosewood" aria-hidden="true" />
                خدمات محبوب
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {popular.map((service) => (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => setSelected(service)}
                    className="group flex cursor-pointer items-center gap-4 rounded-2xl bg-card p-3 text-start shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift"
                  >
                    <img src={service.image} alt={service.title} className="size-16 shrink-0 rounded-xl object-cover" loading="lazy" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold">{service.title}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{formatDurationFa(service.durationMin)}</span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold">{priceText(service)}</span>
                  </button>
                ))}
              </div>
            </Container>
          </section>
        )}

        <section className="pt-10">
          <Container>
            <div className="flex items-end justify-between gap-4">
              <h2 className="font-display text-3xl font-medium">همه خدمات</h2>
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <SlidersHorizontal className="size-4" aria-hidden="true" />
                {visible.length.toLocaleString("fa-IR")} خدمت
              </p>
            </div>

            {visible.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-dashed border-input bg-card/60 px-6 py-14 text-center">
                <p className="font-display text-2xl">خدمتی با این فیلترها پیدا نشد</p>
                <p className="mt-2 text-sm text-muted-foreground">جستجو یا فیلترها را تغییر بده.</p>
                <Button type="button" variant="outline" className="mt-5" onClick={resetFilters}>
                  پاک کردن فیلترها
                </Button>
              </div>
            ) : (
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {visible.map((service) => (
                  <article
                    key={service.id}
                    className="group flex flex-col overflow-hidden rounded-2xl bg-card shadow-card transition-all duration-500 hover:-translate-y-1 hover:shadow-lift"
                  >
                    <button
                      type="button"
                      onClick={() => setSelected(service)}
                      aria-label={`جزئیات ${service.title}`}
                      className="relative aspect-[16/10] cursor-pointer overflow-hidden"
                    >
                      <img
                        src={service.image}
                        alt={service.title}
                        loading="lazy"
                        className="size-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      {service.popular && (
                        <span className="absolute top-3 end-3 rounded-full bg-blush px-3 py-1 text-xs font-semibold">محبوب</span>
                      )}
                    </button>
                    <div className="flex flex-1 flex-col p-5">
                      <p className="text-xs font-medium text-rosewood">{service.categoryTitle}</p>
                      <h3 className="mt-1 text-lg font-bold">{service.title}</h3>
                      <p className="mt-1.5 text-[0.8125rem] leading-6 text-muted-foreground">{service.description}</p>
                      <p className="mt-3 flex items-center gap-1.5 text-[0.8125rem] text-muted-foreground">
                        <Clock className="size-4" aria-hidden="true" />
                        {formatDurationFa(service.durationMin)}
                      </p>
                      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-5">
                        <p className="font-display text-2xl font-semibold whitespace-nowrap">{priceText(service)}</p>
                        <div className="flex shrink-0 gap-2">
                          <Button type="button" size="sm" variant="outline" onClick={() => setSelected(service)}>
                            جزئیات
                          </Button>
                          <Button asChild size="sm">
                            <Link to="/booking" search={{ service: service.id }}>
                              رزرو
                            </Link>
                          </Button>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </Container>
        </section>
      </main>

      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        {selected && (
          <DialogContent className="max-w-3xl gap-0 overflow-hidden p-0 sm:grid-cols-2">
            <img src={selected.image} alt={selected.title} className="h-52 w-full object-cover sm:h-full" />
            <div className="p-6 sm:p-8 sm:pt-12">
              <p className="text-xs font-medium text-rosewood">{selected.categoryTitle}</p>
              <DialogTitle className="mt-1 font-display text-4xl font-medium">{selected.title}</DialogTitle>
              <DialogDescription className="mt-2 text-[0.9375rem] leading-7">{selected.description}</DialogDescription>
              <ul className="mt-4 space-y-2 text-sm">
                {selected.details.map((detail) => (
                  <li key={detail} className="flex items-center gap-2">
                    <Check className="size-4 shrink-0 text-rosewood" aria-hidden="true" />
                    {detail}
                  </li>
                ))}
              </ul>
              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                <p>
                  تعرفه: <strong className="font-display text-xl">{priceText(selected)}</strong>
                </p>
                <p className="flex items-center gap-1.5 text-muted-foreground">
                  <Clock className="size-4" aria-hidden="true" />
                  {formatDurationFa(selected.durationMin)}
                </p>
              </div>
              <Button asChild className="mt-6">
                <Link to="/booking" search={{ service: selected.id }}>
                  رزرو این خدمت
                  <ArrowLeft aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
      <SiteFooter />
    </>
  );
}
