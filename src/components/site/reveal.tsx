import { useEffect, useRef, type ReactNode } from "react";

/** Fades content in on scroll; anything already on screen is left untouched. */
export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (element.getBoundingClientRect().top < window.innerHeight * 0.95) return;

    element.dataset["reveal"] = "pending";
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Also reveal what an anchor jump has already scrolled past.
        if (!entry || (!entry.isIntersecting && entry.boundingClientRect.top > 0)) return;
        element.dataset["reveal"] = "shown";
        observer.disconnect();
      },
      { rootMargin: "0px 0px -6% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={className}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}
