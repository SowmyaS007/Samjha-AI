import { createServerFn } from "@tanstack/react-start";
import { answerQuestion, explainDocument } from "./saarthi.server";
import { analyzeInputSchema, askInputSchema } from "./saarthi-types";

export const analyzeDocument = createServerFn({ method: "POST" })
  .inputValidator((data) => analyzeInputSchema.parse(data))
  .handler(async ({ data }) => explainDocument(data.language, data.source));

export const askSaarthi = createServerFn({ method: "POST" })
  .inputValidator((data) => askInputSchema.parse(data))
  .handler(async ({ data }) => answerQuestion(data.language, data.messages, data.documentContext));
