import { describe, expect, it } from "vitest";
import { DEFAULT_PDF_SETTINGS, generateResourcePdf } from "@/lib/pdf-resource-builder";

describe("generateResourcePdf", () => {
  it("generates selectable multi-page PDFs using the selected page settings", () => {
    const result = generateResourcePdf({ title: "A mindful guide", author: "SamaChitta", template: "classic", settings: { ...DEFAULT_PDF_SETTINGS, coverPage: false, pageSize: "a5", orientation: "portrait" }, markdown: `# Practice\n\n${"A calming practice with clear steps. ".repeat(900)}\n\n[Explore](https://www.samachitta.com)` });
    expect(result.buffer.subarray(0, 5).toString()).toBe("%PDF-");
    expect(result.buffer.toString("latin1")).toContain("A mindful guide");
    expect(result.pageCount).toBeGreaterThan(1);
  });
  it("supports switching branded template IDs", () => {
    const templates = ["classic", "nature", "workbook", "manifestation", "educational"] as const;
    for (const template of templates) {
      const pdf = generateResourcePdf({ title: "Template test", markdown: "## Gentle notes\n\nA short guide.", template, settings: { ...DEFAULT_PDF_SETTINGS, coverPage: false } });
      expect(pdf.buffer.subarray(0, 5).toString()).toBe("%PDF-");
      expect(pdf.pageCount).toBe(1);
    }
  });
  it("supports contents and closing pages without adding an unnecessary blank page", () => {
    const result = generateResourcePdf({ title: "Contents test", markdown: "## First section\n\nFirst text.\n\n## Second section\n\nSecond text.", template: "educational", settings: { ...DEFAULT_PDF_SETTINGS, coverPage: false, tableOfContents: true, closingPage: true } });
    expect(result.pageCount).toBeGreaterThanOrEqual(3);
    expect(result.buffer.toString("latin1")).toContain("Thank you for being here.");
  });
});
