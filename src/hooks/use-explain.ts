import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useState } from "react";
import { useSaarthi } from "@/lib/saarthi-context";
import { analyzeDocument } from "@/lib/saarthi.functions";
import type { AiErrorCode, DocSource } from "@/lib/saarthi-types";

/** Sends a document to the AI and, on success, makes it the current document. */
export function useExplain() {
  const { lang, setDoc } = useSaarthi();
  const analyze = useServerFn(analyzeDocument);
  const { mutateAsync } = useMutation({ mutationFn: analyze });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<AiErrorCode | null>(null);

  const run = useCallback(
    async (source: DocSource, name: string): Promise<boolean> => {
      setError(null);
      setPending(true);
      try {
        const result = await mutateAsync({ data: { language: lang, source } });
        if (result.ok) {
          setDoc({
            name,
            isSample: source.kind === "sample",
            analysis: result.analysis,
            lang,
            source,
          });
          return true;
        }
        setError(result.error);
      } catch {
        setError("failed");
      } finally {
        setPending(false);
      }
      return false;
    },
    [lang, mutateAsync, setDoc],
  );

  const clearError = useCallback(() => setError(null), []);

  return { run, pending, error, clearError };
}
