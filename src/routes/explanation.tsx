import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Download,
  Languages,
  Loader2,
  MessageCircle,
  Sparkles,
  Square,
  Volume2,
} from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/saarthi/notice";
import { Page } from "@/components/saarthi/site-chrome";
import { useExplain } from "@/hooks/use-explain";
import { useSpeechSynthesis } from "@/hooks/use-speech";
import { buildChecklistText, buildSpokenText } from "@/lib/doc-text";
import { SPEECH_CODES } from "@/lib/languages";
import { pageHead } from "@/lib/page-head";
import { errorText, useSaarthi } from "@/lib/saarthi-context";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/explanation")({
  head: () =>
    pageHead(
      "Your document explained — Saarthi AI",
      "What your document is, what it says, what is missing and what to do next.",
    ),
  component: Explanation,
});

function Section({
  letter,
  title,
  tone = "plain",
  children,
}: {
  letter: string;
  title: string;
  tone?: "plain" | "warning";
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "rounded-2xl border p-5 shadow-soft sm:p-6",
        tone === "warning" ? "border-warning-border bg-warning" : "border-border bg-card",
      )}
    >
      <h2 className="flex items-center gap-3 text-lg font-bold text-navy">
        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-navy text-sm text-navy-foreground">
          {letter}
        </span>
        {title}
      </h2>
      <div className="mt-3 text-base leading-relaxed text-navy">{children}</div>
    </section>
  );
}

function Explanation() {
  const { t, lang, ready, doc } = useSaarthi();
  const tts = useSpeechSynthesis();
  const { run, pending, error } = useExplain();

  if (!ready) return <Page>{null}</Page>;

  if (!doc) {
    return (
      <Page>
        <Notice>{t.noDoc}</Notice>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button asChild size="xl">
            <Link to="/upload">{t.uploadTitle}</Link>
          </Button>
          <Button asChild size="xl" variant="outline">
            <Link to="/sample">{t.sampleTitle}</Link>
          </Button>
        </div>
      </Page>
    );
  }

  const { analysis } = doc;
  const source = doc.source;

  const canSpeak = tts.supported === true && tts.hasVoiceFor(SPEECH_CODES[doc.lang]);

  const toggleListen = () => {
    if (tts.speaking) tts.stop();
    else
      tts.speak(analysis.spokenExplanation ?? buildSpokenText(analysis, t), SPEECH_CODES[doc.lang]);
  };

  const download = () => {
    const blob = new Blob([buildChecklistText(doc, t)], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "saarthi-checklist.txt";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <Page showBack={false}>
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-primary">
            <Sparkles className="size-3.5" aria-hidden="true" />
            {t.aiBadge}
          </span>
          {doc.isSample && (
            <span className="rounded-full bg-warning px-3 py-1 text-xs font-bold uppercase tracking-wide text-warning-foreground">
              {t.demoBadge}
            </span>
          )}
        </div>
        <h1 className="mt-3 break-words text-2xl font-bold tracking-tight text-navy sm:text-3xl">
          {doc.name}
        </h1>
      </div>

      {doc.isSample && <Notice tone="warning">{t.demoNote}</Notice>}
      <Notice>{t.aiNote}</Notice>

      {doc.lang !== lang && source && (
        <Button
          variant="outline"
          size="xl"
          className="w-full border-primary/40 text-primary"
          disabled={pending}
          onClick={() => {
            tts.stop();
            void run(source, doc.name);
          }}
        >
          {pending ? <Loader2 className="animate-spin" /> : <Languages />}
          {pending ? t.analysing : t.reExplain}
        </Button>
      )}
      {error && <Notice tone="error">{errorText(t, error)}</Notice>}

      <div className="grid gap-3 sm:grid-cols-2">
        <Button asChild size="xl">
          <Link to="/chat">
            <MessageCircle />
            {t.askSaarthi}
          </Link>
        </Button>
        <Button size="xl" variant="secondary" disabled={!canSpeak} onClick={toggleListen}>
          {tts.speaking ? <Square fill="currentColor" /> : <Volume2 />}
          {tts.speaking ? t.stop : t.listenExplanation}
        </Button>
      </div>
      {tts.supported !== null && !canSpeak && (
        <p className="text-sm text-muted-foreground">{t.ttsUnavailable}</p>
      )}

      <div lang={doc.lang} className="space-y-4">
        <Section letter="A" title={t.secWhat}>
          <p className="font-bold">{analysis.documentType}</p>
          <p className="mt-1">{analysis.purpose}</p>
        </Section>

        <Section letter="B" title={t.secSays}>
          <p className="whitespace-pre-wrap">{analysis.summary}</p>
        </Section>

        <Section letter="C" title={t.secDo}>
          {analysis.actions.length === 0 ? (
            <p className="text-muted-foreground">{t.secNone}</p>
          ) : (
            <ul className="list-disc space-y-2 pl-5 marker:text-primary">
              {analysis.actions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </Section>

        <Section
          letter="D"
          title={t.secMissing}
          tone={analysis.missing.length > 0 ? "warning" : "plain"}
        >
          {analysis.missing.length === 0 ? (
            <p className="text-muted-foreground">{t.secNone}</p>
          ) : (
            <ul className="list-disc space-y-2 pl-5">
              {analysis.missing.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </Section>

        <Section letter="E" title={t.secNext}>
          {analysis.nextSteps.length === 0 ? (
            <p className="text-muted-foreground">{t.secNone}</p>
          ) : (
            <ol className="space-y-3" data-testid="next-steps">
              {analysis.nextSteps.map((step, index) => (
                <li key={step} className="flex gap-3">
                  <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-teal-soft text-sm font-bold text-teal-strong">
                    {index + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          )}
        </Section>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Button
          size="xl"
          variant="outline"
          className="border-primary/40 text-primary"
          onClick={download}
        >
          <Download />
          {t.download}
        </Button>
        <Button asChild size="xl" variant="ghost">
          <Link to="/dashboard">
            <ArrowLeft />
            {t.back}
          </Link>
        </Button>
      </div>
    </Page>
  );
}
