import { createServerFn } from "@tanstack/react-start";
import { aiConfigured, answerQuestion, explainDocument } from "./saarthi.server";
import { analyzeInputSchema, askInputSchema } from "./saarthi-types";

export const analyzeDocument = createServerFn({ method: "POST" })
  .inputValidator((data) => analyzeInputSchema.parse(data))
  .handler(async ({ data }) => explainDocument(data.language, data.source));

export const askSaarthi = createServerFn({ method: "POST" })
  .inputValidator((data) => askInputSchema.parse(data))
  .handler(async ({ data }) => answerQuestion(data.language, data.messages, data.documentContext));

/** Whether this server can reach the AI. Reports only yes or no, never the key. */
export const getAiStatus = createServerFn({ method: "GET" }).handler(async () => ({
  configured: aiConfigured(),
}));
