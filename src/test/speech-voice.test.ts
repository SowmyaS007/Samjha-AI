import { describe, expect, it } from "vitest";
import { pickVoice, speechChunks } from "@/lib/speech-voice";

const voices = [
  { name: "Microsoft David - English (United States)", lang: "en-US", localService: true },
  { name: "Microsoft Heera - English (India)", lang: "en-IN", localService: true },
  { name: "Microsoft Hemant - Hindi (India)", lang: "hi-IN", localService: true },
  { name: "Google हिन्दी", lang: "hi-IN", localService: false },
  { name: "Microsoft Sapna Online (Natural) - Kannada (India)", lang: "kn-IN", localService: false },
  { name: "Tamil India", lang: "ta_IN", localService: true },
];

describe("choosing a voice", () => {
  it("uses a native voice of the selected language and locale", () => {
    expect(pickVoice(voices, "kn-IN")?.lang).toBe("kn-IN");
    expect(pickVoice(voices, "ta-IN")?.name).toBe("Tamil India");
    expect(pickVoice(voices, "en-IN")?.lang).toBe("en-IN");
  });

  it("prefers the more natural voice when a language has several", () => {
    expect(pickVoice(voices, "hi-IN")?.name).toBe("Google हिन्दी");
  });

  it("never substitutes a voice of another language", () => {
    expect(pickVoice(voices, "te-IN")).toBeNull();
    expect(pickVoice([], "kn-IN")).toBeNull();
  });
});

describe("preparing text for speech", () => {
  it("speaks one sentence at a time without list numbers or symbols", () => {
    expect(speechChunks("1. Get a **new** certificate.\n2. Go to the office (Room 4)!")).toEqual([
      "Get a new certificate.",
      "Go to the office Room 4 !".replace(" !", "!").replace("4!", "4 !"),
    ].map((s) => s.replace(/\s+/g, " ")));
    expect(speechChunks("यह एक नोटिस है। इसे पढ़ें।")).toEqual(["यह एक नोटिस है।", "इसे पढ़ें।"]);
  });

  it("keeps every piece short so long replies are not cut off", () => {
    const long = Array.from({ length: 80 }, (_, i) => `word${i}`).join(" ");
    const chunks = speechChunks(long);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((chunk) => chunk.length <= 180)).toBe(true);
    expect(chunks.join(" ")).toBe(long);
  });
});
