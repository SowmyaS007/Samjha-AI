export class TimedOutError extends Error {
  constructor() {
    super("timed out");
    this.name = "TimedOutError";
  }
}

/**
 * Runs a request with a time limit. When the limit passes the request is cancelled
 * and the promise rejects with TimedOutError, so a screen can never wait forever.
 */
export function withTimeout<T>(run: (signal: AbortSignal) => Promise<T>, ms: number): Promise<T> {
  const controller = new AbortController();
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      controller.abort();
      reject(new TimedOutError());
    }, ms);
    run(controller.signal).then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error("request failed"));
      },
    );
  });
}

/** How long the app waits for the AI before giving the controls back. */
export const ASK_TIMEOUT_MS = 60_000;
export const EXPLAIN_TIMEOUT_MS = 150_000;
