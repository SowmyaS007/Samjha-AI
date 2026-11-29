import { Mic, Square } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  listening: boolean;
  disabled?: boolean;
  onClick: () => void;
  size?: "md" | "lg";
  startLabel: string;
  stopLabel: string;
};

export function MicButton({
  listening,
  disabled = false,
  onClick,
  size = "lg",
  startLabel,
  stopLabel,
}: Props) {
  const big = size === "lg";
  return (
    <span className={cn("relative inline-flex shrink-0", big ? "size-24" : "size-14")}>
      {listening && (
        <span
          className="absolute inset-0 rounded-full bg-destructive/40 animate-ping motion-reduce:animate-none"
          aria-hidden="true"
        />
      )}
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-pressed={listening}
        aria-label={listening ? stopLabel : startLabel}
        className={cn(
          "relative inline-flex size-full cursor-pointer items-center justify-center rounded-full shadow-soft transition-colors focus-visible:outline-hidden focus-visible:ring-4 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-40",
          listening
            ? "bg-destructive text-destructive-foreground"
            : "bg-primary text-primary-foreground hover:bg-primary/90",
        )}
      >
        {listening ? (
          <Square className={big ? "size-9" : "size-5"} fill="currentColor" aria-hidden="true" />
        ) : (
          <Mic className={big ? "size-10" : "size-6"} aria-hidden="true" />
        )}
      </button>
    </span>
  );
}
