import { describe, expect, it } from "vitest";
import { buildChecklistText } from "@/lib/doc-text";
import { STRINGS } from "@/lib/i18n";

describe("downloadable checklist", () => {
  it("lists every next step in order as a numbered tick-box line", () => {
    const text = buildChecklistText(
      {
        name: "notice.pdf",
        isSample: false,
        analysis: {
          isOfficialDocument: true,
          documentType: "Deficiency notice",
          purpose: "p",
          summary: "s",
          actions: [],
          missing: ["Income certificate"],
          nextSteps: ["Get a new income certificate", "Resubmit the documents"],
        },
      },
      STRINGS.en,
    );
    const lines = text.split("\r\n");
    const first = lines.indexOf("[ ] 1. Get a new income certificate");
    expect(first).toBeGreaterThan(-1);
    expect(lines[first + 1]).toBe("[ ] 2. Resubmit the documents");
    expect(lines).toContain("- Income certificate");
    expect(text).toContain(STRINGS.en.aiNote);
  });
});
