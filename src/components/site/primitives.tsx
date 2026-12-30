import type { ReactNode } from "react";

import { salon } from "@/content/salon";
import { cn } from "@/lib/utils";

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("mx-auto w-full max-w-[84rem] px-5 sm:px-8 lg:px-14", className)}>
      {children}
    </div>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span dir="ltr" className={cn("inline-flex flex-col items-center font-latin", className)}>
      <span className="ps-[0.32em] font-sans text-[0.55em] leading-none font-medium tracking-[0.32em]">
        {salon.wordmarkLead}
      </span>
      <span className="mt-1.5 ps-[0.1em] text-[2em] leading-[0.85] tracking-[0.1em]">
        {salon.wordmark}
      </span>
    </span>
  );
}

export function SectionHeading({
  id,
  eyebrow,
  title,
  description,
  action,
  className,
}: {
  id: string;
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-x-6 gap-y-3", className)}>
      <div className="min-w-0">
        {eyebrow && <p className="text-sm font-medium text-rosewood">{eyebrow}</p>}
        <h2
          id={id}
          className="mt-1 font-display text-4xl leading-tight font-medium text-balance sm:text-5xl"
        >
          {title}
        </h2>
        {description && <p className="mt-1.5 text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/** Decorative handwritten note, as in the margins of the reference design. */
export function HandNote({ lines, className }: { lines: string[]; className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none -rotate-8 font-hand leading-[1.75] select-none",
        className,
      )}
    >
      {lines.map((line, index) => (
        <span key={line} className="flex items-center gap-2 whitespace-nowrap">
          {line}
          {index === lines.length - 1 && (
            <svg viewBox="0 0 24 24" className="size-[0.95em]" fill="none" stroke="currentColor">
              <path
                d="M12.3 20.200C7 16 3.2 12.7 3.4 8.600c.2-3.6 5.6-5 8.3-.8 2.2-4.6 8.5-3.6 8.9.4.3 4.3-3.6 7.6-8.3 12z"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </span>
      ))}
      <svg viewBox="0 0 90 12" className="mt-1 w-[5.5em]" fill="none" stroke="currentColor">
        <path
          d="M4 7C28 3 58 2 86 3M20 11c18-3 34-4 50-4"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
