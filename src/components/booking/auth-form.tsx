import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import type { SessionUser } from "@/features/booking/types";
import { loginFn, registerFn } from "@/api";

interface Props {
  onSuccess: (user: SessionUser) => void;
  /** Heading shown above the tabs. */
  title?: string;
  defaultMode?: "login" | "register";
}

export function AuthForm({ onSuccess, title, defaultMode = "login" }: Props) {
  const [mode, setMode] = useState<"login" | "register">(defaultMode);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      const result =
        mode === "register"
          ? await registerFn({ data: { name, phone, password } })
          : await loginFn({ data: { phone, password } });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onSuccess(result.user);
    } catch {
      setError("ارتباط با سرور برقرار نشد. لطفاً دوباره تلاش کنید.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      {title && <h3 className="font-display text-2xl font-medium">{title}</h3>}
      <div className="mt-3 inline-flex rounded-full bg-blush-soft p-1" role="tablist" aria-label="ورود یا ثبت‌نام">
        {(["login", "register"] as const).map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={mode === item}
            onClick={() => {
              setMode(item);
              setError("");
            }}
            className={`cursor-pointer rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${mode === item ? "bg-card shadow-card" : "text-muted-foreground"}`}
          >
            {item === "login" ? "ورود" : "ثبت‌نام"}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mt-4 space-y-3" noValidate>
        {mode === "register" && (
          <div>
            <label htmlFor="auth-name" className="mb-1.5 block text-sm font-bold">
              نام و نام خانوادگی
            </label>
            <input
              id="auth-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              required
              minLength={2}
              maxLength={80}
              className="h-12 w-full rounded-full border border-input bg-background px-5 text-base"
            />
          </div>
        )}
        <div>
          <label htmlFor="auth-phone" className="mb-1.5 block text-sm font-bold">
            شماره موبایل
          </label>
          <input
            id="auth-phone"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            inputMode="tel"
            autoComplete="tel"
            dir="ltr"
            placeholder="09xxxxxxxxx"
            required
            maxLength={20}
            className="h-12 w-full rounded-full border border-input bg-background px-5 text-base"
          />
        </div>
        <div>
          <label htmlFor="auth-password" className="mb-1.5 block text-sm font-bold">
            رمز عبور
          </label>
          <input
            id="auth-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            required
            minLength={mode === "register" ? 6 : 1}
            maxLength={100}
            className="h-12 w-full rounded-full border border-input bg-background px-5 text-base"
          />
          {mode === "register" && <p className="mt-1.5 text-xs text-muted-foreground">حداقل ۶ کاراکتر.</p>}
        </div>
        {error && (
          <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "لطفاً صبر کنید…" : mode === "login" ? "ورود به حساب" : "ساخت حساب"}
        </Button>
      </form>
    </div>
  );
}
