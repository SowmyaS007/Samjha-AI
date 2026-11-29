import { AlertCircle, Info } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tone = "info" | "error" | "warning";

const tones: Record<Tone, string> = {
  info: "border-teal/40 bg-teal-soft text-teal-strong",
  error: "border-destructive/30 bg-destructive/5 text-destructive",
  warning: "border-warning-border bg-warning text-warning-foreground",
};

export function Notice({ tone = "info", children }: { tone?: Tone; children: ReactNode }) {
  const Icon = tone === "info" ? Info : AlertCircle;
  return (
    <div
      role={tone === "error" ? "alert" : "note"}
      className={cn(
        "flex gap-3 rounded-xl border px-4 py-3 text-sm font-medium leading-relaxed",
        tones[tone],
      )}
    >
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** Consent that must be ticked before a document is sent to the AI. */
export function ConsentCheck({
  checked,
  onChange,
  label,
  disabled = false,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-secondary/60 p-4 text-sm leading-relaxed text-navy">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 size-5 shrink-0 cursor-pointer accent-primary"
      />
      <span>{label}</span>
    </label>
  );
}
