import { afterEach, describe, expect, it, vi } from "vitest";
import { aiConfigured, answerQuestion, explainDocument } from "@/lib/saarthi.server";

describe("AI key on the server", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("treats a missing key and the example placeholder as not set up", () => {
    vi.stubEnv("LOVABLE_API_KEY", "");
    expect(aiConfigured()).toBe(false);
    vi.stubEnv("LOVABLE_API_KEY", "replace_with_your_lovable_api_key");
    expect(aiConfigured()).toBe(false);
    vi.stubEnv("LOVABLE_API_KEY", "some-real-looking-key");
    expect(aiConfigured()).toBe(true);
  });

  it("answers with a clear 'not set up' result instead of failing when there is no key", async () => {
    vi.stubEnv("LOVABLE_API_KEY", "");
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await explainDocument("en", { kind: "sample" })).toEqual({
      ok: false,
      error: "not_configured",
    });
    expect(await answerQuestion("en", [{ role: "user", content: "hi" }], undefined)).toEqual({
      ok: false,
      error: "not_configured",
    });
  });
});
