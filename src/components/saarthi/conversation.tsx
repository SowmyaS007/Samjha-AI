import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Send, Square, Volume2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { useSpeechRecognition, useSpeechSynthesis } from "@/hooks/use-speech";
import { SPEECH_CODES } from "@/lib/languages";
import { errorText, useSaarthi } from "@/lib/saarthi-context";
import { askSaarthi } from "@/lib/saarthi.functions";
import type { AiErrorCode, ChatMessage } from "@/lib/saarthi-types";
import { ASK_TIMEOUT_MS, TimedOutError, withTimeout } from "@/lib/with-timeout";
import { cn } from "@/lib/utils";
import { LogoMark } from "./logo";
import { MicButton } from "./mic-button";
import { Notice } from "./notice";

type Props = {
  variant: "voice" | "chat";
  intro: string;
  messages: ChatMessage[];
  setMessages: (messages: ChatMessage[]) => void;
  documentContext?: string | undefined;
  examples?: string[] | undefined;
  initialQuestion?: string | null | undefined;
  onInitialQuestionUsed?: (() => void) | undefined;
};

const INTRO_INDEX = -1;

/** Voice and text conversation with Saarthi. Replies come from the AI, never from canned text. */
export function Conversation({
  variant,
  intro,
  messages,
  setMessages,
  documentContext,
  examples,
  initialQuestion,
  onInitialQuestionUsed,
}: Props) {
  const { lang, t } = useSaarthi();
  const speechCode = SPEECH_CODES[lang];
  const ask = useServerFn(askSaarthi);
  const { mutateAsync } = useMutation({ mutationFn: ask });
  // Own flag rather than the request's: the controls come back in `finally`, whatever happens.
  const [busy, setBusy] = useState(false);
  const tts = useSpeechSynthesis();
  const [input, setInput] = useState("");
  const [error, setError] = useState<AiErrorCode | null>(null);
  const [spokenIndex, setSpokenIndex] = useState<number | null>(null);
  const messagesRef = useRef(messages);
  const busyRef = useRef(false);
  const endRef = useRef<HTMLDivElement | null>(null);
  const usedInitialRef = useRef(false);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const { supported: ttsSupported, speak, stop: stopSpeaking } = tts;

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim().slice(0, 4000);
      if (!text || busyRef.current) return;
      busyRef.current = true;
      setBusy(true);
      setError(null);
      stopSpeaking();
      const next: ChatMessage[] = [...messagesRef.current, { role: "user", content: text }];
      messagesRef.current = next;
      setMessages(next);
      setInput("");
      try {
        const result = await withTimeout(
          (signal) =>
            mutateAsync({
              data: {
                language: lang,
                messages: next.slice(-12),
                ...(documentContext ? { documentContext } : {}),
              },
              signal,
            }),
          ASK_TIMEOUT_MS,
        );
        if (result.ok) {
          const reply = result.reply.slice(0, 4000);
          const withReply: ChatMessage[] = [...next, { role: "assistant", content: reply }];
          messagesRef.current = withReply;
          setMessages(withReply);
          if (ttsSupported) {
            setSpokenIndex(withReply.length - 1);
            speak(reply, speechCode);
          }
        } else {
          setError(result.error);
        }
      } catch (caught) {
        setError(caught instanceof TimedOutError ? "busy" : "failed");
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [
      documentContext,
      lang,
      mutateAsync,
      setMessages,
      speak,
      speechCode,
      stopSpeaking,
      ttsSupported,
    ],
  );

  const recognition = useSpeechRecognition(speechCode, (heard) => void send(heard));

  useEffect(() => {
    if (!initialQuestion || usedInitialRef.current) return;
    usedInitialRef.current = true;
    onInitialQuestionUsed?.();
    void send(initialQuestion);
  }, [initialQuestion, onInitialQuestionUsed, send]);

  useEffect(() => {
    if (messages.length > 0) endRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length, busy]);

  const toggleMic = () => {
    if (recognition.listening) {
      recognition.stop();
    } else {
      stopSpeaking();
      recognition.start();
    }
  };

  const toggleSpeech = (index: number, text: string) => {
    if (tts.speaking && spokenIndex === index) {
      stopSpeaking();
    } else {
      setSpokenIndex(index);
      speak(text, speechCode);
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    recognition.cancel();
    void send(input);
  };

  const micUnavailable = recognition.supported === false;
  const canSpeak = ttsSupported === true && tts.hasVoiceFor(speechCode);
  const showExamples = examples && examples.length > 0 && messages.length === 0;

  const bubble = (index: number, role: ChatMessage["role"], content: string) => {
    const mine = role === "user";
    const playing = tts.speaking && spokenIndex === index;
    return (
      <li key={index} className={cn("flex gap-3", mine && "justify-end")}>
        {!mine && <LogoMark className="mt-1 size-8" />}
        <div
          className={cn(
            "max-w-[85%] rounded-2xl px-4 py-3 text-base leading-relaxed",
            mine
              ? "rounded-br-md bg-primary text-primary-foreground"
              : "rounded-bl-md border border-border bg-card text-card-foreground shadow-xs",
          )}
        >
          <span className="sr-only">{mine ? `${t.you}: ` : "Saarthi: "}</span>
          <p className="whitespace-pre-wrap break-words">{content}</p>
          {!mine && canSpeak && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="-ml-2 mt-1 h-9 text-sm text-primary"
              onClick={() => toggleSpeech(index, content)}
            >
              {playing ? <Square fill="currentColor" /> : <Volume2 />}
              {playing ? t.stop : t.listen}
            </Button>
          )}
        </div>
      </li>
    );
  };

  return (
    <div className="space-y-5">
      <ul className="space-y-4" aria-label="Saarthi">
        {bubble(INTRO_INDEX, "assistant", intro)}
        {messages.map((message, index) => bubble(index, message.role, message.content))}
      </ul>
      <div ref={endRef} />

      {showExamples && (
        <div className="flex flex-wrap gap-2">
          {examples.map((example) => (
            <button
              key={example}
              type="button"
              disabled={busy}
              onClick={() => {
                recognition.cancel();
                void send(example);
              }}
              className="cursor-pointer rounded-full border border-teal/50 bg-teal-soft px-4 py-2 text-left text-sm font-medium text-teal-strong transition-colors hover:bg-accent disabled:opacity-50"
            >
              {example}
            </button>
          ))}
        </div>
      )}

      {error && <Notice tone="error">{errorText(t, error)}</Notice>}

      <div className="sticky bottom-3 rounded-3xl border border-border bg-card p-4 shadow-soft sm:p-5">
        {variant === "voice" && (
          <div className="flex justify-center pb-4">
            <MicButton
              listening={recognition.listening}
              disabled={recognition.supported !== true || busy}
              onClick={toggleMic}
              startLabel={t.startSpeaking}
              stopLabel={t.stop}
            />
          </div>
        )}

        <div
          aria-live="polite"
          className="flex min-h-9 flex-wrap items-center justify-center gap-2 pb-3 text-center text-sm font-semibold text-navy"
        >
          {recognition.listening ? (
            <>
              <span className="relative inline-flex size-3" aria-hidden="true">
                <span className="absolute inset-0 rounded-full bg-destructive animate-ping motion-reduce:animate-none" />
                <span className="relative size-3 rounded-full bg-destructive" />
              </span>
              <span>{t.listening}</span>
              {recognition.interim && (
                <span className="w-full text-base font-normal text-muted-foreground">
                  “{recognition.interim}”
                </span>
              )}
            </>
          ) : busy ? (
            <>
              <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
              <span>{t.thinking}</span>
            </>
          ) : tts.speaking ? (
            <>
              <Volume2 className="size-4 animate-pulse text-primary" aria-hidden="true" />
              <span>{t.speaking}</span>
              <Button type="button" variant="outline" size="sm" onClick={stopSpeaking}>
                <Square fill="currentColor" />
                {t.stop}
              </Button>
            </>
          ) : recognition.supported ? (
            <span className="font-medium text-muted-foreground">{t.tapToSpeak}</span>
          ) : null}
        </div>

        <form onSubmit={onSubmit} className="flex items-center gap-2">
          {variant === "chat" && (
            <MicButton
              size="md"
              listening={recognition.listening}
              disabled={recognition.supported !== true || busy}
              onClick={toggleMic}
              startLabel={t.startSpeaking}
              stopLabel={t.stop}
            />
          )}
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={t.askPlaceholder}
            aria-label={t.askPlaceholder}
            maxLength={4000}
            className="h-14 min-w-0 flex-1 rounded-2xl border border-input bg-background px-4 text-base text-navy outline-hidden placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          />
          <Button
            type="submit"
            size="xl"
            className="shrink-0 px-4 sm:px-6"
            disabled={busy || !input.trim()}
          >
            <Send />
            <span className="hidden sm:inline">{t.send}</span>
            <span className="sr-only sm:hidden">{t.send}</span>
          </Button>
        </form>

        <div className="space-y-2 pt-3 empty:hidden">
          {micUnavailable && <Notice>{t.voiceUnavailable}</Notice>}
          {recognition.problem === "blocked" && <Notice tone="warning">{t.micBlocked}</Notice>}
          {recognition.problem === "failed" && <Notice tone="warning">{t.errGeneric}</Notice>}
          {ttsSupported !== null && !canSpeak && (
            <p className="text-center text-xs text-muted-foreground">{t.ttsUnavailable}</p>
          )}
        </div>
      </div>
    </div>
  );
}
