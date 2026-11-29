import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, FileUp, Mic, ScrollText, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/saarthi/logo";
import { MicButton } from "@/components/saarthi/mic-button";
import { Notice } from "@/components/saarthi/notice";
import { Page } from "@/components/saarthi/site-chrome";
import { useSpeechRecognition } from "@/hooks/use-speech";
import { SPEECH_CODES } from "@/lib/languages";
import { pageHead } from "@/lib/page-head";
import { useSaarthi } from "@/lib/saarthi-context";

export const Route = createFileRoute("/dashboard")({
  head: () =>
    pageHead(
      "Dashboard — Saarthi AI",
      "Talk to Saarthi, upload a document, or try a fictional sample notice.",
    ),
  component: Dashboard,
});

function Dashboard() {
  const { t, lang, setPendingQuestion } = useSaarthi();
  const navigate = useNavigate();
  const [input, setInput] = useState("");

  const askQuestion = (question: string) => {
    const text = question.trim();
    if (!text) return;
    setPendingQuestion(text);
    void navigate({ to: "/voice" });
  };

  const recognition = useSpeechRecognition(SPEECH_CODES[lang], askQuestion);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    askQuestion(input);
  };

  const cards = [
    { to: "/voice", icon: Mic, title: t.talkTitle, desc: t.talkDesc, demo: false },
    { to: "/upload", icon: FileUp, title: t.uploadTitle, desc: t.uploadDesc, demo: false },
    { to: "/sample", icon: ScrollText, title: t.sampleTitle, desc: t.sampleDesc, demo: true },
  ] as const;

  return (
    <Page showBack={false}>
      <div className="flex items-start gap-4 rounded-3xl bg-navy p-6 text-navy-foreground shadow-soft sm:p-8">
        <span className="rounded-2xl bg-navy-foreground p-2">
          <LogoMark className="size-10" />
        </span>
        <h1 className="text-xl font-bold leading-snug sm:text-2xl">{t.dashHello}</h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map(({ to, icon: Icon, title, desc, demo }) => (
          <Link
            key={to}
            to={to}
            className="group flex flex-col rounded-2xl border border-border bg-card p-5 shadow-soft transition-colors hover:border-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="size-6" aria-hidden="true" />
              </span>
              {demo && (
                <span className="rounded-full bg-warning px-3 py-1 text-xs font-bold uppercase tracking-wide text-warning-foreground">
                  {t.demoBadge}
                </span>
              )}
            </div>
            <h2 className="mt-4 text-lg font-bold text-navy">{title}</h2>
            <p className="mt-1.5 flex-1 leading-relaxed text-muted-foreground">{desc}</p>
            <ArrowRight
              className="mt-4 size-5 text-primary transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        ))}
      </div>

      <section className="rounded-3xl border border-border bg-card p-6 text-center shadow-soft">
        <div className="flex justify-center">
          <MicButton
            listening={recognition.listening}
            disabled={recognition.supported !== true}
            onClick={() => (recognition.listening ? recognition.stop() : recognition.start())}
            startLabel={t.startSpeaking}
            stopLabel={t.stop}
          />
        </div>
        <p aria-live="polite" className="mt-4 min-h-6 font-semibold text-navy">
          {recognition.listening
            ? recognition.interim
              ? `“${recognition.interim}”`
              : t.listening
            : recognition.supported
              ? t.tapToSpeak
              : ""}
        </p>
        <form onSubmit={onSubmit} className="mt-4 flex items-center gap-2">
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={t.askPlaceholder}
            aria-label={t.askPlaceholder}
            maxLength={4000}
            className="h-14 min-w-0 flex-1 rounded-2xl border border-input bg-background px-4 text-base text-navy outline-hidden placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          />
          <Button type="submit" size="xl" className="shrink-0 px-4 sm:px-6" disabled={!input.trim()}>
            <Send />
            <span className="hidden sm:inline">{t.send}</span>
            <span className="sr-only sm:hidden">{t.send}</span>
          </Button>
        </form>
        <div className="mt-3 space-y-2 text-left empty:hidden">
          {recognition.supported === false && <Notice>{t.voiceUnavailable}</Notice>}
          {recognition.problem === "blocked" && <Notice tone="warning">{t.micBlocked}</Notice>}
          {recognition.problem === "failed" && <Notice tone="warning">{t.errGeneric}</Notice>}
        </div>
      </section>
    </Page>
  );
}
