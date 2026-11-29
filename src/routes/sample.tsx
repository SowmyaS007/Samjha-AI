import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2, Sparkles } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConsentCheck, Notice } from "@/components/saarthi/notice";
import { Page } from "@/components/saarthi/site-chrome";
import { useExplain } from "@/hooks/use-explain";
import { pageHead } from "@/lib/page-head";
import { errorText, useSaarthi } from "@/lib/saarthi-context";
import { SAMPLE_NOTICE_NAME, SAMPLE_NOTICE_TEXT } from "@/lib/sample-notice";

export const Route = createFileRoute("/sample")({
  head: () =>
    pageHead(
      "Sample document (demo) — Saarthi AI",
      "See how Saarthi explains a fictional deficiency notice. Every name and number in it is made up.",
    ),
  component: Sample,
});

function Sample() {
  const { t } = useSaarthi();
  const navigate = useNavigate();
  const { run, pending, error } = useExplain();
  const [consent, setConsent] = useState(false);

  const explain = async () => {
    if (await run({ kind: "sample" }, SAMPLE_NOTICE_NAME)) void navigate({ to: "/explanation" });
  };

  return (
    <Page title={t.sampleTitle}>
      <Notice tone="warning">
        <span className="mr-2 rounded-full bg-warning-foreground px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-warning">
          {t.demoBadge}
        </span>
        {t.demoNote}
      </Notice>

      <article
        lang="en"
        className="max-h-[28rem] overflow-auto rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-8"
      >
        <pre className="whitespace-pre-wrap break-words font-mono text-sm leading-relaxed text-navy">
          {SAMPLE_NOTICE_TEXT}
        </pre>
      </article>

      <ConsentCheck checked={consent} onChange={setConsent} label={t.consent} disabled={pending} />

      {error && <Notice tone="error">{errorText(t, error)}</Notice>}

      <Button size="xl" className="w-full" disabled={!consent || pending} onClick={() => void explain()}>
        {pending ? <Loader2 className="animate-spin" /> : <Sparkles />}
        {pending ? t.analysing : t.sampleUnderstand}
      </Button>
    </Page>
  );
}
