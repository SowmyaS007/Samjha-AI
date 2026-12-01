import { z } from "zod";
import { LANGS } from "./languages";
import { ALLOWED_UPLOAD_TYPES } from "./upload-rules";

export const analysisSchema = z.object({
  isOfficialDocument: z.boolean(),
  documentType: z.string(),
  purpose: z.string(),
  summary: z.string(),
  actions: z.array(z.string()),
  missing: z.array(z.string()),
  nextSteps: z.array(z.string()),
  // Written to be heard, not read. Optional: explanations saved before it existed lack it.
  spokenExplanation: z.string().optional(),
});
export type Analysis = z.infer<typeof analysisSchema>;

export const docSourceSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("sample") }),
  z.object({
    kind: z.literal("file"),
    name: z.string().min(1).max(200),
    mimeType: z.enum(ALLOWED_UPLOAD_TYPES),
    // 5 MB of file is about 6.7 MB of base64 text.
    dataBase64: z.string().min(1).max(7_200_000),
  }),
]);
export type DocSource = z.infer<typeof docSourceSchema>;

export const chatMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(4000),
});
export type ChatMessage = z.infer<typeof chatMessageSchema>;

export const analyzeInputSchema = z.object({
  language: z.enum(LANGS),
  source: docSourceSchema,
});

export const askInputSchema = z.object({
  language: z.enum(LANGS),
  messages: z.array(chatMessageSchema).min(1).max(12),
  documentContext: z.string().max(12_000).optional(),
});

export type AiErrorCode = "busy" | "credits" | "failed" | "not_document" | "not_configured";
export type AnalyzeResult = { ok: true; analysis: Analysis } | { ok: false; error: AiErrorCode };
export type AskResult = { ok: true; reply: string } | { ok: false; error: AiErrorCode };
