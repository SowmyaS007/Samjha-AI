import { cn } from "@/lib/utils";

/** Speech bubble with a path leading to a destination: speak, then find your way. */
export function LogoMark({ className }: { className?: string | undefined }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-10 shrink-0", className)} aria-hidden="true">
      <path
        d="M13 4h14a9 9 0 0 1 9 9v8a9 9 0 0 1-9 9h-8.5L9 37l1.6-8.2A9 9 0 0 1 4 21v-8a9 9 0 0 1 9-9z"
        fill="var(--primary)"
      />
      <path
        d="M13 23c0-6 14-3 14-10"
        fill="none"
        stroke="var(--primary-foreground)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeDasharray="0.1 4.6"
      />
      <circle cx="13" cy="23.5" r="2.6" fill="var(--primary-foreground)" />
      <circle
        cx="27"
        cy="12.5"
        r="3.4"
        fill="var(--teal)"
        stroke="var(--primary-foreground)"
        strokeWidth="1.6"
      />
    </svg>
  );
}

export function Logo({ large = false }: { large?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark className={large ? "size-16" : "size-9"} />
      <span
        className={cn(
          "font-extrabold tracking-tight text-navy",
          large ? "text-4xl sm:text-5xl" : "text-xl",
        )}
      >
        Saarthi <span className="text-primary">AI</span>
      </span>
    </span>
  );
}
