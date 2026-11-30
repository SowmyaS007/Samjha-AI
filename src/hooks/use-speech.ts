import { useCallback, useEffect, useRef, useState } from "react";
import { pickVoice, speechChunks } from "@/lib/speech-voice";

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

/** One listening session. `finish` releases the microphone and is safe to call twice. */
type Session = { recognition: Recognition; finish: (deliver: boolean) => void };

const MAX_LISTEN_MS = 30_000;
/** Some browsers never report that listening ended; after this long it is ended for them. */
const END_GRACE_MS = 2_500;

/** Browser speech-to-text. `supported` is null until the browser has been checked. */
export function useSpeechRecognition(langCode: string, onFinal: (text: string) => void) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [problem, setProblem] = useState<RecognitionProblem>(null);
  const sessionRef = useRef<Session | null>(null);
  const onFinalRef = useRef(onFinal);

  useEffect(() => {
    onFinalRef.current = onFinal;
  }, [onFinal]);

  useEffect(() => {
    setSupported(Boolean(recognitionCtor()));
    return () => {
      sessionRef.current?.finish(false);
    };
  }, []);

  const start = useCallback(() => {
    const Ctor = recognitionCtor();
    if (!Ctor || sessionRef.current) return;
    const recognition = new Ctor();
    recognition.lang = langCode;
    recognition.continuous = false;
    recognition.interimResults = true;

    let heard = "";
    let done = false;
    const timers: ReturnType<typeof setTimeout>[] = [];

    const finish = (deliver: boolean) => {
      if (done) return;
      done = true;
      timers.forEach(clearTimeout);
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      try {
        recognition.abort();
      } catch {
        // Already stopped.
      }
      if (sessionRef.current?.recognition === recognition) sessionRef.current = null;
      setListening(false);
      setInterim("");
      const text = heard.trim();
      if (deliver && text) onFinalRef.current(text);
    };

    recognition.onresult = (event) => {
      let text = "";
      for (let i = 0; i < event.results.length; i += 1) {
        const alternative = event.results[i]?.[0];
        if (alternative) text += alternative.transcript;
      }
      heard = text;
      setInterim(text);
    };
    recognition.onerror = (event) => {
      if (event.error !== "no-speech" && event.error !== "aborted") {
        const blocked = ["not-allowed", "service-not-allowed", "audio-capture"];
        setProblem(blocked.includes(event.error) ? "blocked" : "failed");
      }
      // "end" normally follows an error; do not depend on it.
      timers.push(setTimeout(() => finish(true), 1_000));
    };
    recognition.onend = () => finish(true);

    sessionRef.current = { recognition, finish };
    setProblem(null);
    setInterim("");
    try {
      recognition.start();
      setListening(true);
      timers.push(setTimeout(() => finish(true), MAX_LISTEN_MS));
    } catch {
      finish(false);
      setProblem("failed");
    }
  }, [langCode]);

  /** Stops listening and sends what was heard. */
  const stop = useCallback(() => {
    const session = sessionRef.current;
    if (!session) return;
    try {
      session.recognition.stop();
    } catch {
      // Already stopped.
    }
    setTimeout(() => session.finish(true), END_GRACE_MS);
  }, []);

  /** Stops listening and throws away what was heard. */
  const cancel = useCallback(() => {
    sessionRef.current?.finish(false);
  }, []);

  return { supported, listening, interim, problem, start, stop, cancel };
}

/** Browser text-to-speech. `supported` is null until the browser has been checked. */
export function useSpeechSynthesis() {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voicesChecked, setVoicesChecked] = useState(false);
  const runRef = useRef(0);
  // Browsers stop sending "end" events for utterances nothing refers to any more.
  const liveRef = useRef<SpeechSynthesisUtterance[]>([]);
  const watchRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearWatch = useCallback(() => {
    if (watchRef.current !== null) {
      clearInterval(watchRef.current);
      watchRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!("speechSynthesis" in window)) {
      setSupported(false);
      return;
    }
    setSupported(true);
    const synth = window.speechSynthesis;
    const load = () => {
      const list = synth.getVoices();
      setVoices(list);
      if (list.length > 0) setVoicesChecked(true);
    };
    load();
    synth.addEventListener("voiceschanged", load);
    // Voices arrive a moment after the page opens; after this the list is taken as final.
    const settle = setTimeout(() => setVoicesChecked(true), 2_000);
    return () => {
      clearTimeout(settle);
      synth.removeEventListener("voiceschanged", load);
      runRef.current += 1;
      clearWatch();
      liveRef.current = [];
      synth.cancel();
    };
  }, [clearWatch]);

  const stop = useCallback(() => {
    runRef.current += 1;
    clearWatch();
    liveRef.current = [];
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [clearWatch]);

  /** Speaks the text with the best native voice. Returns false when nothing could be spoken. */
  const speak = useCallback(
    (text: string, langCode: string): boolean => {
      if (!("speechSynthesis" in window)) return false;
      const synth = window.speechSynthesis;
      runRef.current += 1;
      const run = runRef.current;
      clearWatch();
      if (synth.speaking || synth.pending) synth.cancel();

      const voice = pickVoice(synth.getVoices(), langCode);
      const parts = speechChunks(text);
      if (!voice || parts.length === 0) {
        liveRef.current = [];
        setSpeaking(false);
        return false;
      }

      const finish = () => {
        if (run !== runRef.current) return;
        clearWatch();
        liveRef.current = [];
        setSpeaking(false);
      };

      const utterances = parts.map((part, index) => {
        const utterance = new SpeechSynthesisUtterance(part);
        utterance.voice = voice;
        utterance.lang = voice.lang.replace("_", "-");
        utterance.rate = 0.95;
        utterance.pitch = 1;
        utterance.onend = () => {
          if (index === parts.length - 1) finish();
        };
        utterance.onerror = (event) => {
          if (event.error === "interrupted" || event.error === "canceled") return;
          if (run === runRef.current) synth.cancel();
          finish();
        };
        return utterance;
      });
      liveRef.current = utterances;
      setSpeaking(true);
      synth.resume();
      utterances.forEach((utterance) => synth.speak(utterance));

      // Safety net: some browsers never report the end of speech. When the browser
      // itself says it is silent, or far too much time has passed, speaking is over.
      const started = Date.now();
      const limit = 20_000 + text.length * 150;
      let idleTicks = 0;
      watchRef.current = setInterval(() => {
        if (run !== runRef.current) return;
        idleTicks = synth.speaking || synth.pending ? 0 : idleTicks + 1;
        if (idleTicks >= 4 || Date.now() - started > limit) {
          synth.cancel();
          finish();
        }
      }, 500);
      return true;
    },
    [clearWatch],
  );

  /** False once the device's voices are known and none of them speaks this language. */
  const hasVoiceFor = useCallback(
    (langCode: string) =>
      voices.length === 0 ? !voicesChecked : pickVoice(voices, langCode) !== null,
    [voices, voicesChecked],
  );

  return { supported, speaking, speak, stop, hasVoiceFor };
}
