import { useCallback, useEffect, useRef, useState } from "react";

type RecognitionAlternative = { transcript: string };
type RecognitionResult = ArrayLike<RecognitionAlternative> & { isFinal: boolean };
type RecognitionEvent = { results: ArrayLike<RecognitionResult> };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | undefined {
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export type RecognitionProblem = "blocked" | "failed" | null;

/** Browser speech-to-text. `supported` is null until the browser has been checked. */
export function useSpeechRecognition(langCode: string, onFinal: (text: string) => void) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [problem, setProblem] = useState<RecognitionProblem>(null);
  const recognitionRef = useRef<Recognition | null>(null);
  const heardRef = useRef("");
  const onFinalRef = useRef(onFinal);

  useEffect(() => {
    onFinalRef.current = onFinal;
  }, [onFinal]);

  useEffect(() => {
    setSupported(Boolean(recognitionCtor()));
    return () => {
      const recognition = recognitionRef.current;
      if (recognition) {
        recognition.onend = null;
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.abort();
      }
    };
  }, []);

  const start = useCallback(() => {
    const Ctor = recognitionCtor();
    if (!Ctor || recognitionRef.current) return;
    const recognition = new Ctor();
    recognition.lang = langCode;
    recognition.continuous = false;
    recognition.interimResults = true;
    heardRef.current = "";
    recognition.onresult = (event) => {
      let heard = "";
      for (let i = 0; i < event.results.length; i += 1) {
        const alternative = event.results[i]?.[0];
        if (alternative) heard += alternative.transcript;
      }
      heardRef.current = heard;
      setInterim(heard);
    };
    recognition.onerror = (event) => {
      if (event.error === "no-speech" || event.error === "aborted") return;
      const blocked = ["not-allowed", "service-not-allowed", "audio-capture"];
      setProblem(blocked.includes(event.error) ? "blocked" : "failed");
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setListening(false);
      setInterim("");
      const heard = heardRef.current.trim();
      heardRef.current = "";
      if (heard) onFinalRef.current(heard);
    };
    recognitionRef.current = recognition;
    setProblem(null);
    setInterim("");
    try {
      recognition.start();
      setListening(true);
    } catch {
      recognitionRef.current = null;
      setProblem("failed");
    }
  }, [langCode]);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  return { supported, listening, interim, problem, start, stop };
}

/** Splits long text so browsers that cut off long utterances still read all of it. */
function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?।])\s+|\n+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

/** Browser text-to-speech. `supported` is null until the browser has been checked. */
export function useSpeechSynthesis() {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const runRef = useRef(0);

  useEffect(() => {
    if (!("speechSynthesis" in window)) {
      setSupported(false);
      return;
    }
    setSupported(true);
    const synth = window.speechSynthesis;
    const load = () => setVoices(synth.getVoices());
    load();
    synth.addEventListener("voiceschanged", load);
    return () => {
      synth.removeEventListener("voiceschanged", load);
      synth.cancel();
    };
  }, []);

  const findVoice = useCallback(
    (langCode: string) => {
      const prefix = langCode.slice(0, 2).toLowerCase();
      const normalised = (voice: SpeechSynthesisVoice) => voice.lang.replace("_", "-").toLowerCase();
      return (
        voices.find((voice) => normalised(voice) === langCode.toLowerCase()) ??
        voices.find((voice) => normalised(voice).startsWith(prefix))
      );
    },
    [voices],
  );

  const stop = useCallback(() => {
    runRef.current += 1;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const speak = useCallback(
    (text: string, langCode: string) => {
      if (!("speechSynthesis" in window)) return;
      const synth = window.speechSynthesis;
      synth.cancel();
      const run = (runRef.current += 1);
      const parts = sentences(text);
      if (parts.length === 0) return;
      const voice = findVoice(langCode);
      setSpeaking(true);
      parts.forEach((part, index) => {
        const utterance = new SpeechSynthesisUtterance(part);
        utterance.lang = langCode;
        if (voice) utterance.voice = voice;
        utterance.rate = 0.95;
        const finish = () => {
          if (run === runRef.current && index === parts.length - 1) setSpeaking(false);
        };
        utterance.onend = finish;
        utterance.onerror = () => {
          if (run === runRef.current) setSpeaking(false);
        };
        synth.speak(utterance);
      });
    },
    [findVoice],
  );

  /** False only once voices have loaded and none matches the language. */
  const hasVoiceFor = useCallback(
    (langCode: string) => voices.length === 0 || Boolean(findVoice(langCode)),
    [voices, findVoice],
  );

  return { supported, speaking, speak, stop, hasVoiceFor };
}
