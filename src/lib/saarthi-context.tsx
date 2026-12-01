import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { z } from "zod";
import { STRINGS, type Strings } from "./i18n";
import { DEFAULT_LANG, LANGS, isLang, type Lang } from "./languages";
import {
  analysisSchema,
  type AiErrorCode,
  type Analysis,
  type ChatMessage,
  type DocSource,
} from "./saarthi-types";

/** The document being discussed. `source` is kept in memory only, so it is gone after a reload. */
export type CurrentDoc = {
  name: string;
  isSample: boolean;
  analysis: Analysis;
  lang: Lang;
  source?: DocSource;
};

const LANG_KEY = "saarthi.lang";
const DOC_KEY = "saarthi.doc";

const storedDocSchema = z.object({
  name: z.string(),
  isSample: z.boolean(),
  analysis: analysisSchema,
  lang: z.enum(LANGS),
});

type SaarthiState = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: Strings;
  /** False until the browser's saved language and document have been read. */
  ready: boolean;
  doc: CurrentDoc | null;
  setDoc: (doc: CurrentDoc | null) => void;
  voiceMessages: ChatMessage[];
  setVoiceMessages: (messages: ChatMessage[]) => void;
  chatMessages: ChatMessage[];
  setChatMessages: (messages: ChatMessage[]) => void;
  /** A question asked on the dashboard, waiting to be sent on the voice screen. */
  pendingQuestion: string | null;
  setPendingQuestion: (question: string | null) => void;
};

const SaarthiContext = createContext<SaarthiState | null>(null);

export function SaarthiProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(DEFAULT_LANG);
  const [ready, setReady] = useState(false);
  const [doc, setDocState] = useState<CurrentDoc | null>(null);
  const [voiceMessages, setVoiceMessages] = useState<ChatMessage[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);

  useEffect(() => {
    try {
      const savedLang = window.localStorage.getItem(LANG_KEY);
      if (isLang(savedLang)) setLangState(savedLang);
      const raw = window.sessionStorage.getItem(DOC_KEY);
      if (raw) {
        const parsed = storedDocSchema.safeParse(JSON.parse(raw));
        if (parsed.success) {
          setDocState(
            parsed.data.isSample ? { ...parsed.data, source: { kind: "sample" } } : parsed.data,
          );
        }
      }
    } catch {
      // Storage can be blocked; the app still works without it.
    }
    setReady(true);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(LANG_KEY, next);
    } catch {
      // Ignore blocked storage.
    }
  }, []);

  const setDoc = useCallback((next: CurrentDoc | null) => {
    setDocState(next);
    setChatMessages([]);
    try {
      if (next) {
        const { name, isSample, analysis, lang: docLang } = next;
        window.sessionStorage.setItem(
          DOC_KEY,
          JSON.stringify({ name, isSample, analysis, lang: docLang }),
        );
      } else {
        window.sessionStorage.removeItem(DOC_KEY);
      }
    } catch {
      // Ignore blocked storage.
    }
  }, []);

  const value = useMemo<SaarthiState>(
    () => ({
      lang,
      setLang,
      t: STRINGS[lang],
      ready,
      doc,
      setDoc,
      voiceMessages,
      setVoiceMessages,
      chatMessages,
      setChatMessages,
      pendingQuestion,
      setPendingQuestion,
    }),
    [lang, setLang, ready, doc, setDoc, voiceMessages, chatMessages, pendingQuestion],
  );

  return <SaarthiContext.Provider value={value}>{children}</SaarthiContext.Provider>;
}

export function useSaarthi(): SaarthiState {
  const state = useContext(SaarthiContext);
  if (!state) throw new Error("useSaarthi must be used inside SaarthiProvider");
  return state;
}

export function errorText(t: Strings, code: AiErrorCode): string {
  if (code === "busy") return t.errBusy;
  if (code === "credits") return t.errCredits;
  if (code === "not_document") return t.errNotDocument;
  if (code === "not_configured") return t.errNotConfigured;
  return t.errGeneric;
}
