import { describe, expect, it } from "vitest";
import { TimedOutError, withTimeout } from "@/lib/with-timeout";

describe("request time limit", () => {
  it("gives up and cancels a request that never answers", async () => {
    let cancelled = false;
    const never = (signal: AbortSignal) =>
      new Promise<string>(() => {
        signal.addEventListener("abort", () => {
          cancelled = true;
        });
      });
    await expect(withTimeout(never, 20)).rejects.toBeInstanceOf(TimedOutError);
    expect(cancelled).toBe(true);
  });

  it("returns the answer when it arrives in time", async () => {
    await expect(withTimeout(() => Promise.resolve("ok"), 1000)).resolves.toBe("ok");
  });
});
