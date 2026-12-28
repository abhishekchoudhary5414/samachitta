import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { compressPdf } from "./pdf-compression";

describe("compressPdf", () => {
  it("returns a valid PDF no larger than the original", async () => {
    const document = await PDFDocument.create();
    document.addPage();
    const bytes = await document.save();
    const buffer = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(buffer).set(bytes);
    const original = new File([buffer], "resource.pdf", {
      type: "application/pdf",
    });

    const result = await compressPdf(original);
    const optimizedDocument = await PDFDocument.load(
      await result.file.arrayBuffer(),
    );

    expect(result.skipped).toBe(false);
    expect(result.file.size).toBeLessThanOrEqual(original.size);
    expect(optimizedDocument.getPageCount()).toBe(1);
    expect(result.compressed).toBe(result.file.size < original.size);
  });

  it("reports PDFs above the browser size limit without loading them", async () => {
    const original = new File(["pdf"], "large.pdf", {
      type: "application/pdf",
    });
    Object.defineProperty(original, "size", { value: 100 * 1024 * 1024 + 1 });

    const result = await compressPdf(original);

    expect(result).toEqual({
      file: original,
      compressed: false,
      skipped: true,
    });
  });
});
