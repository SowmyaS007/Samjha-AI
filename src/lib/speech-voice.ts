/** The parts of a browser voice that matter when choosing one. */
export type VoiceInfo = { name: string; lang: string; localService?: boolean };

const normalise = (lang: string) => lang.replace("_", "-").toLowerCase();

/**
 * Best voice for a language, or null when the device has none for it.
 * Never falls back to a voice of another language: an English voice reading
 * Kannada or Tamil text is what makes speech sound foreign and robotic.
 */
export function pickVoice<V extends VoiceInfo>(voices: readonly V[], langCode: string): V | null {
  const wanted = langCode.toLowerCase();
  const prefix = wanted.slice(0, 2);
  let best: V | null = null;
  let bestScore = Number.NEGATIVE_INFINITY;
  for (const voice of voices) {
    const lang = normalise(voice.lang);
    if (lang !== prefix && !lang.startsWith(`${prefix}-`)) continue;
    let score = 0;
    if (lang === wanted) score += 4;
    // Neural and online voices sound far more human than the small offline ones.
    if (/natural|neural|online|enhanced|premium|siri|google|network|wavenet/i.test(voice.name)) {
      score += 3;
    }
    if (/espeak|compact|-local/i.test(voice.name)) score -= 3;
    if (voice.localService === false) score += 1;
    if (score > bestScore) {
      best = voice;
      bestScore = score;
    }
  }
  return best;
}

const MAX_CHUNK = 180;

function splitLong(sentence: string): string[] {
  const chunks: string[] = [];
  let current = "";
  const push = (piece: string) => {
    if (current && current.length + piece.length + 1 > MAX_CHUNK) {
      chunks.push(current);
      current = piece;
    } else {
      current = current ? `${current} ${piece}` : piece;
    }
  };
  for (const clause of sentence.split(/(?:[,;:]\s+)/)) {
    if (clause.length <= MAX_CHUNK) push(clause);
    else for (const word of clause.split(" ")) push(word);
  }
  if (current) chunks.push(current);
  return chunks;
}

/**
 * Turns written text into short pieces to speak one after another. Each piece is a
 * sentence, so the voice pauses where a person would, and symbols that voices read
 * out literally (list numbers, asterisks, brackets, slashes) are removed.
 */
export function speechChunks(text: string): string[] {
  const cleaned = text
    .replace(/[*#_`~>|]/g, " ")
    .replace(/^\s*(?:\d+[.)]|[-•–])\s+/gm, "")
    .replace(/[()[\]{}"“”]/g, " ")
    .replace(/\s*\/\s*/g, " ");
  const parts = cleaned.split(/([.!?।॥]+)\s+|\n+/);
  const chunks: string[] = [];
  for (let i = 0; i < parts.length; i += 2) {
    const sentence = `${parts[i] ?? ""}${parts[i + 1] ?? ""}`.replace(/\s+/g, " ").trim();
    if (!sentence) continue;
    if (sentence.length <= MAX_CHUNK) chunks.push(sentence);
    else chunks.push(...splitLong(sentence));
  }
  return chunks;
}
