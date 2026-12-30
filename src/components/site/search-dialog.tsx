import { Search } from "lucide-react";
import { useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { faqs, navigation, priceList, services } from "@/content/salon";
import { formatToman, normalizePersian } from "@/lib/format";

const entries = [
  ...services.map((item) => ({ label: item.title, note: item.description, target: "services" })),
  ...priceList.map((item) => ({
    label: `تعرفه ${item.title}`,
    note: `${item.startsFrom ? "از " : ""}${formatToman(item.price)}`,
    target: "pricing",
  })),
  ...faqs.map((item) => ({ label: item.question, note: item.answer, target: "faq" })),
  ...navigation.map((item) => ({ label: item.label, note: "بخش سایت", target: item.id })),
];

export function SearchDialog() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const needle = normalizePersian(query);
  const results = needle
    ? entries.filter((entry) => normalizePersian(entry.label + entry.note).includes(needle))
    : entries.slice(0, services.length);

  function goTo(target: string) {
    setOpen(false);
    window.setTimeout(() => document.getElementById(target)?.scrollIntoView(), 250);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setQuery("");
      }}
    >
      <DialogTrigger
        aria-label="جستجو"
        className="grid size-11 cursor-pointer place-items-center rounded-full transition-colors hover:bg-blush-soft"
      >
        <Search className="size-5" strokeWidth={1.6} />
      </DialogTrigger>
      <DialogContent
        className="top-[8%] translate-y-0 content-start"
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <DialogTitle className="font-display text-3xl font-medium">دنبال چه می‌گردی؟</DialogTitle>
        <DialogDescription className="sr-only">
          جستجو در خدمات، تعرفه‌ها و پرسش‌ها
        </DialogDescription>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="عبارت جستجو"
          placeholder="مثلاً ترمیم، ژلیش، زمان کاشت"
          className="h-12 w-full rounded-full border border-input bg-card px-5 text-base placeholder:text-muted-foreground"
        />
        <ul className="-mx-2 max-h-[50vh] overflow-y-auto">
          {results.map((entry) => (
            <li key={`${entry.target}-${entry.label}`}>
              <button
                type="button"
                onClick={() => goTo(entry.target)}
                className="w-full cursor-pointer rounded-lg px-3 py-2.5 text-start transition-colors hover:bg-blush-soft"
              >
                <span className="block text-sm font-semibold">{entry.label}</span>
                <span className="block truncate text-sm text-muted-foreground">{entry.note}</span>
              </button>
            </li>
          ))}
        </ul>
        {results.length === 0 && (
          <p className="text-sm text-muted-foreground">
            چیزی پیدا نشد. نام یک خدمت مثل «لمینت» را امتحان کن.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
