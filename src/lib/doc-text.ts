import type { Strings } from "./i18n";
import type { Analysis } from "./saarthi-types";

type DocInfo = { name: string; isSample: boolean; analysis: Analysis };

/** The downloadable next-steps checklist, as plain text that opens on any phone or computer. */
export function buildChecklistText(doc: DocInfo, t: Strings): string {
  const { analysis } = doc;
  const lines: string[] = [`Saarthi AI — ${t.secNext}`, doc.name];
  if (doc.isSample) lines.push(`${t.demoBadge}: ${t.demoNote}`);
  lines.push("", `${t.secWhat} ${analysis.documentType}`, "", t.secNext);
  analysis.nextSteps.forEach((step, index) => lines.push(`[ ] ${index + 1}. ${step}`));
  lines.push("", t.secMissing);
  if (analysis.missing.length === 0) lines.push(`- ${t.secNone}`);
  for (const item of analysis.missing) lines.push(`- ${item}`);
  lines.push("", t.aiNote, t.disclaimer);
  // The byte-order mark makes older Windows apps show Indian scripts correctly.
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

/** What is read aloud by "Listen to Explanation". */
export function buildSpokenText(analysis: Analysis, t: Strings): string {
  const parts = [analysis.documentType, analysis.purpose, analysis.summary];
  if (analysis.actions.length > 0) parts.push(t.secDo, ...analysis.actions);
  if (analysis.missing.length > 0) parts.push(t.secMissing, ...analysis.missing);
  if (analysis.nextSteps.length > 0) parts.push(t.secNext, ...analysis.nextSteps);
  return parts.join("\n");
}

/** The document, as the AI sees it when answering follow-up questions. */
export function buildDocumentContext(doc: DocInfo): string {
  const { analysis } = doc;
  const list = (items: string[]) => (items.length > 0 ? items.map((i) => `- ${i}`).join("\n") : "- none");
  return [
    `Document name: ${doc.name}`,
    doc.isSample ? "This is a fictional sample notice used for a demo." : "",
    `Type: ${analysis.documentType}`,
    `Purpose: ${analysis.purpose}`,
    `Summary: ${analysis.summary}`,
    `Actions requested:\n${list(analysis.actions)}`,
    `Missing or inconsistent:\n${list(analysis.missing)}`,
    `Next steps:\n${list(analysis.nextSteps)}`,
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, 12_000);
}
