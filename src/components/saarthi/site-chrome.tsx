import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { useSaarthi } from "@/lib/saarthi-context";
import { getAiStatus } from "@/lib/saarthi.functions";
import { LanguageSelect } from "./language-select";
import { Logo } from "./logo";
import { Notice } from "./notice";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4">
        <Link
          to="/"
          aria-label="Samjha AI"
          className="rounded-lg focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Logo />
        </Link>
        <LanguageSelect />
      </div>
    </header>
  );
}

/** Shown on every screen while the server has no AI key, so nobody waits for an answer that cannot come. */
export function AiStatusBanner() {
  const { t } = useSaarthi();
  const fetchStatus = useServerFn(getAiStatus);
  const { data } = useQuery({
    queryKey: ["ai-status"],
    queryFn: () => fetchStatus(),
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
  });
  if (!data || data.configured) return null;
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-4" data-testid="ai-not-configured">
      <Notice tone="warning">{t.errNotConfigured}</Notice>
    </div>
  );
}

export function SiteFooter() {
  const { t } = useSaarthi();
  return (
    <footer className="mt-12 bg-navy py-8 text-navy-foreground">
      <div className="mx-auto flex max-w-5xl gap-3 px-4 text-sm leading-relaxed">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-teal" aria-hidden="true" />
        <div className="space-y-2">
          <p>{t.disclaimer}</p>
          <p className="font-semibold">{t.neverShare}</p>
        </div>
      </div>
    </footer>
  );
}

/** Shared frame for the inner screens: a way back to the dashboard and a heading. */
export function Page({
  title,
  children,
  showBack = true,
}: {
  title?: string | undefined;
  children: ReactNode;
  showBack?: boolean;
}) {
  const { t } = useSaarthi();
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:py-10">
      {showBack && (
        <Link
          to="/dashboard"
          className="inline-flex h-10 items-center gap-2 rounded-full pr-3 text-sm font-semibold text-primary hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          {t.back}
        </Link>
      )}
      {title && (
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-navy sm:text-3xl">{title}</h1>
      )}
      <div className="mt-6 space-y-6">{children}</div>
    </div>
  );
}
