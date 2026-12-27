import { describe, expect, it } from "vitest";
import {
  DEFAULT_PDF_SETTINGS,
  generateResourcePdf,
  type PdfTemplate,
} from "./pdf-resource-builder";

describe("generateResourcePdf", () => {
  it("uses the selected theme's colors in exported PDFs", () => {
    const getFirstTextColor = (template: PdfTemplate) => {
      const { buffer } = generateResourcePdf({
        title: "A mindful guide",
        markdown: "# Begin with one breath",
        template,
        settings: {
          ...DEFAULT_PDF_SETTINGS,
          coverPage: false,
          footer: false,
          pageNumbers: false,
        },
      });
      const match = buffer
        .toString("latin1")
        .match(/([0-9.]+) ([0-9.]+) ([0-9.]+) rg/);

      return match?.slice(1, 4);
    };

    expect(getFirstTextColor("classic")).not.toEqual(
      getFirstTextColor("nature"),
    );
  });

  it("does not embed a resource thumbnail when it is not in the content", () => {
    const { buffer } = generateResourcePdf({
      title: "A mindful guide",
      markdown: "Content without an inserted image.",
      template: "classic",
      settings: {
        ...DEFAULT_PDF_SETTINGS,
        footer: false,
        pageNumbers: false,
      },
    });

    expect(buffer.toString("latin1")).not.toContain("/Subtype /Image");
  });

  it("embeds compressed WebP images in exported PDFs", () => {
    const webpImage =
      "data:image/webp;base64,UklGRhQCAABXRUJQVlA4WAoAAAAgAAAAAAAAAAAASUNDUMgBAAAAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADZWUDggJgAAAJABAJ0BKgEAAQABQCYlAE6XQABzAAD+2ib9CjZRMU/m+x7McAAA";
    const { buffer } = generateResourcePdf({
      title: "A mindful guide",
      markdown: "![A small leaf](drive:compressed_webp)",
      template: "classic",
      settings: {
        ...DEFAULT_PDF_SETTINGS,
        coverPage: false,
        footer: false,
        pageNumbers: false,
      },
      images: { compressed_webp: webpImage },
    });

    expect(buffer.toString("latin1")).toContain("/Subtype /Image");
  });
});
