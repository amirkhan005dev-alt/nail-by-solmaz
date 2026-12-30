import { Pencil, Plus, Trash2, Upload } from "lucide-react";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { Service, ServiceCategory } from "@/features/booking/types";
import { formatDurationFa } from "@/lib/datetime";
import { formatToman } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  adminDeleteCategoryFn,
  adminDeleteServiceFn,
  adminSaveCategoryFn,
  adminSaveServiceFn,
  adminServicesFn,
} from "@/api";

export const Route = createFileRoute("/admin/services")({
  loader: async () => {
    const result = await adminServicesFn();
    return result.ok ? { services: result.services, categories: result.categories } : { services: [], categories: [] };
  },
  head: () => ({ meta: [{ title: "مدیریت خدمات | Nail by Solmaz" }] }),
  component: AdminServicesPage,
});

interface FormState {
  id?: string;
  categoryId: string;
  title: string;
  description: string;
  detailsText: string;
  price: string;
  startsFrom: boolean;
  durationMin: string;
  image: string;
  popular: boolean;
  active: boolean;
}

const emptyForm = (categoryId: string): FormState => ({
  categoryId,
  title: "",
  description: "",
  detailsText: "",
  price: "",
  startsFrom: false,
  durationMin: "60",
  image: "",
  popular: false,
  active: true,
});

function formFromService(service: Service): FormState {
  return {
    id: service.id,
    categoryId: service.categoryId ?? "",
    title: service.title,
    description: service.description,
    detailsText: service.details.join("\n"),
    price: String(service.price),
    startsFrom: service.startsFrom,
    durationMin: String(service.durationMin),
    image: service.image,
    popular: service.popular,
    active: service.active,
  };
}

async function fileToDataUrl(file: File): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("read failed"));
    reader.readAsDataURL(file);
  });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error("decode failed"));
    element.src = rawUrl;
  });
  const maxW = 900;
  const scale = Math.min(1, maxW / img.naturalWidth);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas unavailable");
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.82);
}

function AdminServicesPage() {
  const initial = Route.useLoaderData();
  const [services, setServices] = useState<Service[]>(initial.services);
  const [categories, setCategories] = useState<ServiceCategory[]>(initial.categories);
  const [form, setForm] = useState<FormState | null>(null);
  const [newCategory, setNewCategory] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const imageChoices = Array.from(new Set(services.map((item) => item.image).filter((src) => src && !src.startsWith("data:"))));

  async function refresh() {
    const result = await adminServicesFn();
    if (result.ok) {
      setServices(result.services);
      setCategories(result.categories);
    }
  }

  async function onPickFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !form) return;
    if (!file.type.startsWith("image/")) {
      setMessage({ type: "error", text: "فقط فایل تصویری مجاز است." });
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setMessage({ type: "error", text: "حجم عکس باید کمتر از ۸ مگابایت باشد." });
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      if (dataUrl.length > 1_600_000) {
        setMessage({ type: "error", text: "عکس پس از فشرده‌سازی هنوز بزرگ است. عکس کوچک‌تری انتخاب کنید." });
        return;
      }
      setForm((current) => (current ? { ...current, image: dataUrl } : current));
    } catch {
      setMessage({ type: "error", text: "خواندن عکس ناموفق بود." });
    } finally {
      setUploading(false);
    }
  }

  async function saveService(event: FormEvent) {
    event.preventDefault();
    if (!form) return;
    setBusy(true);
    setMessage(null);
    try {
      const result = await adminSaveServiceFn({
        data: {
          ...(form.id ? { id: form.id } : {}),
          categoryId: form.categoryId || null,
          title: form.title,
          description: form.description,
          details: form.detailsText.split("\n").map((line) => line.trim()).filter(Boolean),
          price: Number(form.price),
          startsFrom: form.startsFrom,
          durationMin: Number(form.durationMin),
          image: form.image,
          popular: form.popular,
          active: form.active,
        },
      });
      if (!result.ok) {
        setMessage({ type: "error", text: result.error });
        return;
      }
      setForm(null);
      setMessage({ type: "ok", text: "خدمت ذخیره شد." });
      await refresh();
    } catch {
      setMessage({ type: "error", text: "ارتباط با سرور برقرار نشد." });
    } finally {
      setBusy(false);
    }
  }

  async function removeService(service: Service) {
    setBusy(true);
    setMessage(null);
    try {
      const result = await adminDeleteServiceFn({ data: { id: service.id } });
      if (!result.ok) {
        setMessage({ type: "error", text: result.error });
        return;
      }
      setMessage({ type: "ok", text: result.deactivated ? "این خدمت نوبت ثبت‌شده دارد، پس به‌جای حذف غیرفعال شد." : "خدمت حذف شد." });
      await refresh();
    } catch {
      setMessage({ type: "error", text: "ارتباط با سرور برقرار نشد." });
    } finally {
      setBusy(false);
    }
  }

  async function addCategory() {
    if (!newCategory.trim()) return;
    setBusy(true);
    try {
      const result = await adminSaveCategoryFn({ data: { id: null, title: newCategory } });
      if (!result.ok) {
        setMessage({ type: "error", text: result.error });
        return;
      }
      setCategories(result.categories);
      setNewCategory("");
    } finally {
      setBusy(false);
    }
  }

  async function removeCategory(category: ServiceCategory) {
    setBusy(true);
    try {
      const result = await adminDeleteCategoryFn({ data: { id: category.id } });
      if (!result.ok) setMessage({ type: "error", text: result.error });
      else {
        setMessage({ type: "ok", text: "دسته‌بندی حذف شد." });
        await refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-card p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-3xl font-medium">مدیریت خدمات</h2>
          <Button onClick={() => setForm(emptyForm(categories[0]?.id ?? ""))}>
            <Plus aria-hidden="true" />
            افزودن خدمت
          </Button>
        </div>

        {message && (
          <p role="status" className={cn("mt-4 rounded-xl px-4 py-2.5 text-sm", message.type === "ok" ? "bg-emerald-50 text-emerald-900" : "bg-destructive/10 text-destructive")}>
            {message.text}
          </p>
        )}

        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {services.map((service) => (
            <article key={service.id} className={cn("flex flex-col overflow-hidden rounded-2xl border border-border", !service.active && "opacity-60")}>
              {service.image ? (
                <img src={service.image} alt="" className="aspect-[16/9] w-full object-cover" />
              ) : (
                <div className="grid aspect-[16/9] w-full place-items-center bg-muted text-xs text-muted-foreground">بدون عکس</div>
              )}
              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-rosewood">{service.categoryTitle || "بدون دسته"}</p>
                    <h3 className="font-bold">{service.title}</h3>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    {service.popular && <span className="rounded-full bg-blush px-2 py-0.5 text-[0.6875rem] font-semibold">محبوب</span>}
                    {!service.active && <span className="rounded-full bg-muted px-2 py-0.5 text-[0.6875rem]">غیرفعال</span>}
                  </div>
                </div>
                <p className="mt-1.5 line-clamp-2 text-xs leading-6 text-muted-foreground">{service.description}</p>
                <p className="mt-2 text-sm font-semibold">
                  {service.price === 0 ? "رایگان" : `${service.startsFrom ? "از " : ""}${formatToman(service.price)}`}
                  <span className="ms-2 text-xs font-normal text-muted-foreground">{formatDurationFa(service.durationMin)}</span>
                </p>
                <div className="mt-auto flex gap-2 pt-4">
                  <Button size="sm" variant="outline" onClick={() => setForm(formFromService(service))}>
                    <Pencil aria-hidden="true" />
                    ویرایش
                  </Button>
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => void removeService(service)}>
                    <Trash2 aria-hidden="true" />
                    حذف
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-card p-5 shadow-card sm:p-6">
        <h2 className="font-display text-3xl font-medium">دسته‌بندی‌ها</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {categories.map((category) => (
            <span key={category.id} className="inline-flex items-center gap-2 rounded-full bg-blush-soft px-4 py-2 text-sm">
              {category.title}
              <button
                type="button"
                aria-label={`حذف دسته ${category.title}`}
                disabled={busy}
                onClick={() => void removeCategory(category)}
                className="cursor-pointer text-muted-foreground hover:text-destructive"
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <input
            value={newCategory}
            onChange={(event) => setNewCategory(event.target.value)}
            placeholder="نام دسته‌بندی جدید"
            aria-label="نام دسته‌بندی جدید"
            className="h-11 w-64 rounded-full border border-input bg-background px-4 text-sm"
          />
          <Button variant="outline" disabled={busy || !newCategory.trim()} onClick={() => void addCategory()}>
            افزودن دسته‌بندی
          </Button>
        </div>
      </div>

      <Dialog open={form !== null} onOpenChange={(open) => !open && setForm(null)}>
        {form && (
          <DialogContent className="max-w-2xl">
            <DialogTitle className="font-display text-3xl font-medium">{form.id ? "ویرایش خدمت" : "افزودن خدمت"}</DialogTitle>
            <DialogDescription className="sr-only">فرم اطلاعات خدمت شامل نام، دسته، قیمت، مدت و عکس</DialogDescription>
            <form onSubmit={saveService} className="mt-2 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="svc-title" className="mb-1.5 block text-sm font-bold">نام خدمت</label>
                <input id="svc-title" required minLength={2} maxLength={100} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="h-12 w-full rounded-full border border-input bg-background px-5 text-base" />
              </div>
              <div>
                <label htmlFor="svc-cat" className="mb-1.5 block text-sm font-bold">دسته‌بندی</label>
                <select id="svc-cat" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="h-12 w-full rounded-full border border-input bg-background px-4 text-sm">
                  <option value="">بدون دسته</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.title}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="svc-duration" className="mb-1.5 block text-sm font-bold">مدت زمان (دقیقه)</label>
                <input id="svc-duration" type="number" required min={5} max={600} step={5} value={form.durationMin} onChange={(e) => setForm({ ...form, durationMin: e.target.value })} className="h-12 w-full rounded-full border border-input bg-background px-5 text-base" />
              </div>
              <div>
                <label htmlFor="svc-price" className="mb-1.5 block text-sm font-bold">قیمت (تومان)</label>
                <input id="svc-price" type="number" required min={0} step={10000} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="h-12 w-full rounded-full border border-input bg-background px-5 text-base" />
              </div>
              <div className="flex items-end gap-4 pb-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.startsFrom} onChange={(e) => setForm({ ...form, startsFrom: e.target.checked })} className="size-4" />
                  قیمت «از» شروع می‌شود
                </label>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="svc-desc" className="mb-1.5 block text-sm font-bold">توضیح کوتاه</label>
                <textarea id="svc-desc" rows={2} maxLength={1000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-2xl border border-input bg-background px-5 py-3 text-base" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="svc-details" className="mb-1.5 block text-sm font-bold">ویژگی‌ها (هر خط یک مورد)</label>
                <textarea id="svc-details" rows={3} value={form.detailsText} onChange={(e) => setForm({ ...form, detailsText: e.target.value })} className="w-full rounded-2xl border border-input bg-background px-5 py-3 text-base" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="svc-image" className="mb-1.5 block text-sm font-bold">عکس خدمت (آدرس تصویر یا بارگذاری)</label>
                <div className="flex flex-wrap gap-2">
                  <input id="svc-image" dir="ltr" value={form.image.startsWith("data:") ? "عکس بارگذاری‌شده" : form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="/__l5e/assets-v1/..." className="h-12 min-w-0 flex-1 rounded-full border border-input bg-background px-5 text-sm" />
                  <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={(e) => void onPickFile(e)} />
                  <Button type="button" variant="outline" disabled={uploading} onClick={() => fileInput.current?.click()}>
                    <Upload aria-hidden="true" />
                    {uploading ? "در حال بارگذاری…" : "بارگذاری عکس"}
                  </Button>
                </div>
                {form.image && <img src={form.image} alt="پیش‌نمایش" className="mt-3 h-28 w-44 rounded-xl object-cover" />}
                {imageChoices.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {imageChoices.map((src) => (
                      <button key={src} type="button" onClick={() => setForm({ ...form, image: src })} aria-label="انتخاب این عکس" className={cn("size-14 overflow-hidden rounded-lg border-2", form.image === src ? "border-primary" : "border-transparent")}>
                        <img src={src} alt="" className="size-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-5 sm:col-span-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.popular} onChange={(e) => setForm({ ...form, popular: e.target.checked })} className="size-4" />
                  نمایش در خدمات محبوب
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="size-4" />
                  فعال و قابل رزرو
                </label>
              </div>
              <div className="flex justify-end gap-3 sm:col-span-2">
                <Button type="button" variant="outline" onClick={() => setForm(null)}>انصراف</Button>
                <Button type="submit" disabled={busy}>{busy ? "در حال ذخیره…" : "ذخیره خدمت"}</Button>
              </div>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
