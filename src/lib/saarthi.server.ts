import {
  CancelledError,
  GatewayError,
  PaymentRequiredError,
  RateLimitError,
  TimeoutError,
  generateResponse,
} from "@lovable.dev/ai-gateway";
import { LANGUAGE_NAMES, type Lang } from "./languages";
import { SAMPLE_NOTICE_TEXT } from "./sample-notice";
import {
  analysisSchema,
  type AiErrorCode,
  type AnalyzeResult,
  type AskResult,
  type ChatMessage,
  type DocSource,
} from "./saarthi-types";

/** Time limits on the AI itself, a little shorter than the ones the screens wait for. */
const ASK_LIMIT_MS = 50_000;
const EXPLAIN_LIMIT_MS = 135_000;

function guideRules(lang: Lang): string {
  return [
    "You are Saarthi, a warm and patient guide who helps people in India understand official paperwork: government forms, notices, application procedures and document requirements.",
    `Write only in ${LANGUAGE_NAMES[lang]}, whatever language the document or the question is in.`,
    "Use simple everyday words and short sentences, as if speaking to someone with little experience of offices or smartphones. Explain any official term you must use.",
    `Sound like a native ${LANGUAGE_NAMES[lang]} speaker talking kindly to a neighbour. Use the words people actually say at home, not stiff official or textbook words and not a word-for-word translation from English.`,
    "Write plain text only: no markdown, no asterisks, no headings, no tables.",
    "Never ask for Aadhaar numbers, OTPs, PAN numbers, bank account details, passwords or government login details. If the person shares one, tell them kindly not to share it and do not repeat it.",
    "Do not repeat ID numbers, account numbers or phone numbers that appear in a document; refer to them generally.",
    "You are an independent assistant, not a government office. You cannot submit applications, verify identity or documents, decide eligibility or promise approval. Say so when it matters.",
    "Only state fees, deadlines, office addresses, website names or rules that appear in the document or that you are sure of. Otherwise say you are not sure and suggest asking the concerned office or checking its official portal.",
  ].join("\n");
}

const analysisJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "isOfficialDocument",
    "documentType",
    "purpose",
    "summary",
    "actions",
    "missing",
    "nextSteps",
    "spokenExplanation",
  ],
  properties: {
    isOfficialDocument: {
      type: "boolean",
      description:
        "False when the file is not a form, notice, letter, certificate or other paperwork, or cannot be read at all.",
    },
    documentType: { type: "string", description: "What kind of document this is, in a few words." },
    purpose: { type: "string", description: "One or two sentences on why this document exists." },
    summary: {
      type: "string",
      description:
        "What the document says, in simple everyday language, in three to six sentences.",
    },
    actions: {
      type: "array",
      items: { type: "string" },
      description: "Each thing the document asks the person to do, with any deadline it states.",
    },
    missing: {
      type: "array",
      items: { type: "string" },
      description:
        "Missing fields, requested documents and possible inconsistencies. Empty when there are none.",
    },
    nextSteps: {
      type: "array",
      items: { type: "string" },
      description: "An ordered, practical checklist of what to do next, one short step per item.",
    },
    spokenExplanation: {
      type: "string",
      description:
        "The whole explanation rewritten to be read aloud by a voice, as a friendly person would explain it face to face. Six to ten short sentences. Begin warmly by saying what this paper is, then what it asks for, what is missing, and what to do first, and end with one reassuring line. No lists, numbering, headings, brackets, abbreviations or reference numbers. Write dates and amounts the way people say them aloud.",
    },
  },
} as const;

function toErrorCode(error: unknown): AiErrorCode {
  if (error instanceof PaymentRequiredError) return "credits";
  if (error instanceof RateLimitError) return "busy";
  if (error instanceof TimeoutError || error instanceof CancelledError) return "busy";
  if (error instanceof GatewayError) {
    console.error("Saarthi AI request failed", error.code, error.httpStatus);
  } else {
    console.error("Saarthi AI request failed", error);
  }
  return "failed";
}

type OutputPart = { type: string; text?: unknown };
type OutputItem = { type: string; content?: unknown };

/** Collects the text of a Responses result; null when the model declined. */
function readOutputText(output: readonly OutputItem[]): string | null {
  let text = "";
  for (const item of output) {
    if (item.type !== "message" || !Array.isArray(item.content)) continue;
    for (const part of item.content as OutputPart[]) {
      if (part.type === "refusal") return null;
      if (part.type === "output_text" && typeof part.text === "string") text += part.text;
    }
  }
  return text.trim() ? text : null;
}

export async function explainDocument(lang: Lang, source: DocSource): Promise<AnalyzeResult> {
  const instructions = [
    guideRules(lang),
    "The person has given you one document. Explain it by filling in every field.",
    "Base everything on what the document itself shows. Do not invent content that is not there. If part of it is unreadable, say so in the summary.",
  ].join("\n");

  try {
    const response = await generateResponse(
      {
        model: "openai/gpt-6-astra",
        instructions,
        reasoning: { effort: "low" },
        input: [
          {
            role: "user",
            content:
              source.kind === "sample"
                ? [{ type: "input_text", text: SAMPLE_NOTICE_TEXT }]
                : source.mimeType === "application/pdf"
                  ? [
                      { type: "input_text", text: "Please explain this document." },
                      {
                        type: "input_file",
                        filename: source.name,
                        file_data: `data:application/pdf;base64,${source.dataBase64}`,
                      },
                    ]
                  : [
                      { type: "input_text", text: "Please explain this document." },
                      {
                        type: "input_image",
                        detail: "high",
                        image_url: `data:${source.mimeType};base64,${source.dataBase64}`,
                      },
                    ],
          },
        ],
        text: {
          format: {
            type: "json_schema",
            name: "document_explanation",
            strict: true,
            schema: analysisJsonSchema,
          },
        },
      },
      { signal: AbortSignal.timeout(EXPLAIN_LIMIT_MS) },
    );

    const text = readOutputText(response.output);
    if (!text) return { ok: false, error: "failed" };
    const parsed = analysisSchema.safeParse(JSON.parse(text));
    if (!parsed.success) return { ok: false, error: "failed" };
    if (!parsed.data.isOfficialDocument) return { ok: false, error: "not_document" };
    return { ok: true, analysis: parsed.data };
  } catch (error) {
    return { ok: false, error: toErrorCode(error) };
  }
}

export async function answerQuestion(
  lang: Lang,
  messages: ChatMessage[],
  documentContext: string | undefined,
): Promise<AskResult> {
  const instructions = [
    guideRules(lang),
    "Keep answers short, three to six sentences, because they are read aloud by a voice. Talk the person through it in flowing spoken sentences, for example first do this, then do that, rather than numbered lists, brackets or abbreviations.",
    documentContext
      ? `The person is asking about this document. Answer from it and stay on it:\n${documentContext}`
      : "No document has been shared in this conversation. Give general guidance and, where it helps, suggest uploading the document so you can explain it.",
  ].join("\n");

  try {
    const response = await generateResponse(
      {
        model: "openai/gpt-6-astra",
        instructions,
        reasoning: { effort: "low" },
        input: messages.map((message) => ({ role: message.role, content: message.content })),
      },
      { signal: AbortSignal.timeout(ASK_LIMIT_MS) },
    );
    const reply = readOutputText(response.output);
    if (!reply) return { ok: false, error: "failed" };
    return { ok: true, reply: reply.trim() };
  } catch (error) {
    return { ok: false, error: toErrorCode(error) };
  }
}
