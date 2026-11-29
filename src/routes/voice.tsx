import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";
import { Conversation } from "@/components/saarthi/conversation";
import { Page } from "@/components/saarthi/site-chrome";
import { pageHead } from "@/lib/page-head";
import { useSaarthi } from "@/lib/saarthi-context";

export const Route = createFileRoute("/voice")({
  head: () =>
    pageHead(
      "Talk to Saarthi — Saarthi AI",
      "Ask about official paperwork by voice or text, and hear the answer in your language.",
    ),
  component: Voice,
});

function Voice() {
  const { t, voiceMessages, setVoiceMessages, pendingQuestion, setPendingQuestion } = useSaarthi();
  const clearPending = useCallback(() => setPendingQuestion(null), [setPendingQuestion]);
  return (
    <Page title={t.talkTitle}>
      <Conversation
        variant="voice"
        intro={t.voiceIntro}
        messages={voiceMessages}
        setMessages={setVoiceMessages}
        initialQuestion={pendingQuestion}
        onInitialQuestionUsed={clearPending}
      />
    </Page>
  );
}
