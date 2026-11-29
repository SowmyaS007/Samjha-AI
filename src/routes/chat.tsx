import { createFileRoute, Link } from "@tanstack/react-router";
import { FileText } from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Conversation } from "@/components/saarthi/conversation";
import { Notice } from "@/components/saarthi/notice";
import { Page } from "@/components/saarthi/site-chrome";
import { buildDocumentContext } from "@/lib/doc-text";
import { pageHead } from "@/lib/page-head";
import { useSaarthi } from "@/lib/saarthi-context";

export const Route = createFileRoute("/chat")({
  head: () =>
    pageHead(
      "Ask Saarthi — Saarthi AI",
      "Ask follow-up questions about your document by voice or text.",
    ),
  component: Chat,
});

function Chat() {
  const { t, ready, doc, chatMessages, setChatMessages } = useSaarthi();
  const context = useMemo(() => (doc ? buildDocumentContext(doc) : undefined), [doc]);

  if (!ready) return <Page title={t.askSaarthi}>{null}</Page>;

  if (!doc) {
    return (
      <Page title={t.askSaarthi}>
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

  return (
    <Page title={t.askSaarthi}>
      <Link
        to="/explanation"
        className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs hover:border-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
      >
        <FileText className="size-6 shrink-0 text-primary" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm text-muted-foreground">{t.chatAbout}</span>
          <span className="block truncate font-semibold text-navy">{doc.name}</span>
        </span>
        {doc.isSample && (
          <span className="shrink-0 rounded-full bg-warning px-3 py-1 text-xs font-bold uppercase tracking-wide text-warning-foreground">
            {t.demoBadge}
          </span>
        )}
      </Link>
      <Conversation
        variant="chat"
        intro={doc.analysis.summary}
        messages={chatMessages}
        setMessages={setChatMessages}
        documentContext={context}
        examples={[t.ex1, t.ex2, t.ex3, t.ex4, t.ex5]}
      />
    </Page>
  );
}
