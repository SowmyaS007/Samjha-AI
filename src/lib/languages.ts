export const LANGS = ["en", "kn", "hi", "ta", "te"] as const;
export type Lang = (typeof LANGS)[number];

export const DEFAULT_LANG: Lang = "en";

/** Name of each language written in that language, for the selector. */
export const NATIVE_NAMES: Record<Lang, string> = {
  en: "English",
  kn: "ಕನ್ನಡ",
  hi: "हिन्दी",
  ta: "தமிழ்",
  te: "తెలుగు",
};

/** English names, used when telling the AI which language to answer in. */
export const LANGUAGE_NAMES: Record<Lang, string> = {
  en: "English",
  kn: "Kannada",
  hi: "Hindi",
  ta: "Tamil",
  te: "Telugu",
};

/** Locale codes for browser speech recognition and speech synthesis. */
export const SPEECH_CODES: Record<Lang, string> = {
  en: "en-IN",
  kn: "kn-IN",
  hi: "hi-IN",
  ta: "ta-IN",
  te: "te-IN",
};

export function isLang(value: unknown): value is Lang {
  return typeof value === "string" && (LANGS as readonly string[]).includes(value);
}
