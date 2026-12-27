import { jsPDF } from "jspdf";
import { parseResourceMarkdown } from "@/lib/pdf-resource-markdown";
import { coverScene, lotus, pageArt, path } from "./pdf-art";
import { THEMES, TYPE, type RGB } from "./pdf-theme";
export { parseResourceMarkdown } from "@/lib/pdf-resource-markdown";

export const PDF_TEMPLATES = [
  "classic",
  "nature",
  "workbook",
  "manifestation",
  "educational",
] as const;
export type PdfTemplate = (typeof PDF_TEMPLATES)[number];
export type PdfSettings = {
  pageSize: "a4" | "a5" | "letter";
  orientation: "portrait" | "landscape";
  fontSize: number;
  headingSize: number;
  lineSpacing: number;
  margin: number;
  fontFamily?: "helvetica" | "times" | "courier";
  coverPage: boolean;
  header: boolean;
  footer: boolean;
  pageNumbers: boolean;
  tableOfContents: boolean;
  watermark: boolean;
  closingPage: boolean;
};
export const DEFAULT_PDF_SETTINGS: PdfSettings = {
  pageSize: "a4",
  orientation: "portrait",
  fontSize: 11,
  headingSize: 19,
  lineSpacing: 1.5,
  margin: 48,
  coverPage: true,
  header: true,
  footer: true,
  pageNumbers: true,
  tableOfContents: false,
  watermark: false,
  closingPage: false,
};

const LINK = /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g;
const plain = (value: string) =>
  value
    .replace(/!?\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, "$1 ($2)")
    .replace(/\*\*|__|~~|`|\*|_/g, "");

export function generateResourcePdf(input: {
  title: string;
  subtitle?: string | null;
  author?: string | null;
  markdown: string;
  template: PdfTemplate;
  settings: PdfSettings;
  images?: Record<string, string>;
  imageCaptions?: Record<string, string>;
  logo?: string;
  description?: string;
  tags?: string[];
}) {
  const { title, subtitle, author, markdown, settings } = input;
  const t = THEMES[input.template];
  const font = settings.fontFamily || "helvetica";
  const doc = new jsPDF({
    unit: "pt",
    format: settings.pageSize,
    orientation: settings.orientation,
  });
  doc.setProperties({
    title,
    subject: input.description || subtitle || title,
    author: author || "SamaChitta",
    keywords: (input.tags || []).join(", "),
    creator: "SamaChitta",
  });
  doc.setLanguage("en-US");
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  const margin = Math.min(Math.max(settings.margin, 40), width / 4);
  const bottom = height - Math.max(margin, 112);
  const contentWidth = width - margin * 2;
  const blocks = parseResourceMarkdown(markdown);
  const headings = blocks.filter((b) => b.type === "heading");
  const destinations = new Map<number, number>();
  const tocLinks: Array<{ index: number; x: number; y: number; page: number }> =
    [];
  let y = margin;

  const style = (
    size: number,
    color: RGB,
    weight = "normal",
    face: string = font,
  ) => {
    doc.setFont(face, weight);
    doc.setFontSize(size);
    doc.setTextColor(...color);
  };
  const addImage = (
    data: string,
    x: number,
    top: number,
    maxW: number,
    maxH: number,
    center = false,
  ) => {
    const p = doc.getImageProperties(data);
    const k = Math.min(maxW / p.width, maxH / p.height);
    const w = p.width * k,
      h = p.height * k;
    doc.addImage(
      data,
      p.fileType,
      center ? x + (maxW - w) / 2 : x,
      top,
      w,
      h,
      undefined,
      "MEDIUM",
    );
    return h;
  };
  const drawLogo = (x: number, top: number, size: number) => {
    if (!input.logo) return;
    try {
      addImage(input.logo, x, top, size, size, true);
    } catch {
      /* Optional logo omitted. */
    }
  };
  /** Faint centred logo behind the page content. */
  const backgroundLogo = () => {
    const size = Math.min(width, height) * 0.6;
    doc.saveGraphicsState();
    doc.setGState(doc.GState({ opacity: 0.06 }));
    drawLogo((width - size) / 2, (height - size) / 2, size);
    doc.restoreGraphicsState();
  };
  const startPage = () => {
    pageArt(doc, width, height, t, doc.getNumberOfPages());
    if (settings.watermark) backgroundLogo();
    if (settings.header) {
      drawLogo(margin, 18, 24);
      style(TYPE.brand, t.green, "bold");
      doc.text("SAMACHITTA", margin + (input.logo ? 32 : 0), 33);
      style(TYPE.brand, t.muted);
      doc.text(title.slice(0, 48), width - margin, 33, { align: "right" });
      doc.setDrawColor(...t.border);
      doc.setLineWidth(0.75);
      doc.line(margin, 52, width - margin, 52);
    }
    y = settings.header ? 82 : margin + 12;
  };
  const pageFooter = () => {
    const site = settings.footer ? "www.samachitta.com  ·  © SamaChitta" : "";
    const number = settings.pageNumbers
      ? `${site ? "   ·   " : ""}${doc.getNumberOfPages()}`
      : "";
    if (!site && !number) return;
    style(TYPE.brand, t.white);
    doc.text(site + number, width / 2, height - 12, { align: "center" });
  };
  const newPage = () => {
    pageFooter();
    doc.addPage();
    startPage();
  };
  const ensure = (needed: number) => {
    if (y + needed > bottom) newPage();
  };
  const linkedText = (value: string, x: number) => {
    let cursor = 0;
    const write = (text: string, url?: string) => {
      doc.setTextColor(...(url ? t.green : t.ink));
      if (url) doc.textWithLink(text, x, y, { url });
      else doc.text(text, x, y);
      x += doc.getTextWidth(text);
    };
    for (const m of value.matchAll(LINK)) {
      write(plain(value.slice(cursor, m.index)));
      write(plain(m[1]), m[2]);
      cursor = (m.index ?? 0) + m[0].length;
    }
    write(plain(value.slice(cursor)));
  };

  if (settings.coverPage) {
    doc.setFillColor(...t.sky);
    doc.rect(0, 0, width, height, "F");
    coverScene(doc, width, height, t);
    drawLogo(width / 2 - 32, 36, 64);
    style(11, t.green, "bold");
    doc.text("SAMACHITTA  ·  MINDFUL LIVING", width / 2, 122, {
      align: "center",
    });
    style(TYPE.cover, t.ink, "bold");
    const lines: string[] = doc
      .splitTextToSize(title, contentWidth)
      .slice(0, 4);
    let top = Math.max(170, height * 0.24);
    doc.text(lines, width / 2, top, { align: "center" });
    top += lines.length * 38;
    lotus(doc, width / 2, top + 6, 0.35, t.accent);
    top += 30;
    if (subtitle) {
      style(TYPE.subtitle, t.green);
      const sub: string[] = doc.splitTextToSize(subtitle, contentWidth);
      doc.text(sub, width / 2, top, { align: "center" });
      top += sub.length * 20 + 6;
    }
    if (author) {
      style(11, t.ink);
      doc.text(`A guide by ${author}`, width / 2, top, { align: "center" });
    }
    style(TYPE.caption, t.green, "bold");
    doc.text("www.samachitta.com", width / 2, height - 12, { align: "center" });
    doc.addPage();
  }
  startPage();

  if (settings.tableOfContents && headings.length) {
    style(TYPE.contents, t.green, "bold");
    doc.text("Contents", margin, y);
    y += 28;
    for (const [index, heading] of headings.entries()) {
      ensure(22);
      const x = margin + Math.max(0, (heading.level || 1) - 1) * 12;
      tocLinks.push({ index, x, y, page: doc.getNumberOfPages() });
      style(settings.fontSize, t.ink);
      doc.text(plain(heading.text || ""), x, y);
      y += 20;
    }
    newPage();
  }

  for (const block of blocks) {
    if (block.type === "pagebreak") {
      newPage();
    } else if (block.type === "rule") {
      ensure(24);
      doc.setDrawColor(...t.primary);
      doc.setLineWidth(1);
      doc.line(margin, y, width / 2 - 24, y);
      doc.line(width / 2 + 24, y, width - margin, y);
      lotus(doc, width / 2, y + 6, 0.28, t.accent);
      y += 22;
    } else if (block.type === "heading") {
      const size = Math.max(
        12,
        settings.headingSize - ((block.level || 2) - 1) * 2,
      );
      style(size, t.green, "bold");
      const lines: string[] = doc.splitTextToSize(
        plain(block.text || ""),
        contentWidth,
      );
      const step = size * 1.3;
      ensure(lines.length * step + 70);
      destinations.set(headings.indexOf(block), doc.getNumberOfPages());
      y += 12;
      style(size, t.green, "bold");
      lines.forEach((line, i) => doc.text(line, margin, y + i * step));
      y += (lines.length - 1) * step + 9;
      doc.setFillColor(...t.accent);
      doc.rect(margin, y, 36, 2.5, "F");
      y += 24;
    } else if (block.type === "table") {
      const rows = block.rows || [];
      const cellW = contentWidth / Math.max(1, rows[0]?.length || 1);
      for (const [ri, row] of rows.entries()) {
        const apply = () =>
          style(settings.fontSize - 1, t.ink, ri === 0 ? "bold" : "normal");
        apply();
        const cells: string[][] = row.map((cell) =>
          doc.splitTextToSize(plain(cell), cellW - 12),
        );
        const rowH = Math.max(
          25,
          ...cells.map((c) => c.length * settings.fontSize * 1.2 + 10),
        );
        ensure(rowH);
        cells.forEach((cell, i) => {
          const x = margin + i * cellW;
          doc.setDrawColor(...t.border);
          doc.setFillColor(...t.tint);
          doc.rect(x, y - 14, cellW, rowH, ri === 0 ? "FD" : "S");
          apply();
          doc.text(cell, x + 6, y);
        });
        y += rowH;
      }
      y += 10;
    } else if (block.type === "image") {
      const data = input.images?.[block.src || ""];
      if (!data) continue;
      try {
        ensure(250);
        y += addImage(data, margin, y, contentWidth, 240, true) + 14;
        const caption = input.imageCaptions?.[block.src || ""];
        if (caption) {
          style(TYPE.caption, t.muted, "italic");
          const lines: string[] = doc.splitTextToSize(caption, contentWidth);
          doc.text(lines, width / 2, y, { align: "center" });
          y += lines.length * 12 + 8;
        }
      } catch {
        /* Unsupported image is omitted safely. */
      }
    } else {
      const raw = block.text || "";
      const code = block.type === "code";
      const quote = block.type === "quote";
      const list = block.type === "list";
      const apply = () =>
        style(
          settings.fontSize - (code ? 1 : 0),
          quote ? t.green : t.ink,
          "normal",
          code ? "courier" : font,
        );
      apply();
      const indent = quote || list ? 14 : 0;
      const lines: string[] = doc.splitTextToSize(
        plain(raw),
        contentWidth - indent,
      );
      const lineHeight = settings.fontSize * settings.lineSpacing;
      const linked =
        block.type === "paragraph" &&
        lines.length === 1 &&
        raw.search(LINK) >= 0;
      ensure(Math.min(lines.length, 2) * lineHeight);
      /* Line by line, so long blocks flow onto the next page. */
      lines.forEach((line, i) => {
        ensure(lineHeight);
        if (quote || code) {
          doc.setFillColor(...t.lightBg);
          doc.rect(
            margin,
            y - lineHeight * 0.72,
            contentWidth,
            lineHeight,
            "F",
          );
          doc.setFillColor(...t.accent);
          if (quote)
            doc.rect(margin, y - lineHeight * 0.72, 3, lineHeight, "F");
        }
        if (list && i === 0)
          path(doc, "M0 0C3 -4 7 -4 10 0C7 4 3 4 0 0Z", {
            x: margin,
            y: y - settings.fontSize * 0.32,
            color: t.primary,
          });
        apply();
        if (linked) linkedText(raw, margin);
        else doc.text(line, margin + indent, y);
        y += lineHeight;
      });
      y += list && blocks[blocks.indexOf(block) + 1]?.type === "list" ? 2 : 10;
    }
  }

  if (settings.closingPage) {
    pageFooter();
    doc.addPage();
    doc.setFillColor(...t.sky);
    doc.rect(0, 0, width, height, "F");
    coverScene(doc, width, height, t);
    style(TYPE.closing, t.green, "bold");
    doc.text("Thank you for being here.", width / 2, height * 0.25, {
      align: "center",
    });
    style(12, t.ink);
    const text = "Explore more free resources at www.samachitta.com";
    doc.textWithLink(
      text,
      width / 2 - doc.getTextWidth(text) / 2,
      height * 0.25 + 30,
      {
        url: "https://www.samachitta.com/free-resources",
      },
    );
  } else pageFooter();

  for (const link of tocLinks) {
    const pageNumber = destinations.get(link.index);
    if (!pageNumber) continue;
    doc.setPage(link.page);
    doc.link(link.x, link.y - 12, width - margin - link.x, 16, { pageNumber });
    style(settings.fontSize, t.muted);
    doc.text(String(pageNumber), width - margin, link.y, { align: "right" });
  }
  doc.setPage(doc.getNumberOfPages());
  return {
    buffer: Buffer.from(doc.output("arraybuffer")),
    pageCount: doc.getNumberOfPages(),
  };
}
