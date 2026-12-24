import { jsPDF } from "jspdf";
import { parseResourceMarkdown } from "@/lib/pdf-resource-markdown";
export { parseResourceMarkdown } from "@/lib/pdf-resource-markdown";

export const PDF_TEMPLATES = ["classic", "nature", "workbook", "manifestation", "educational"] as const;
export type PdfTemplate = (typeof PDF_TEMPLATES)[number];
export type PdfSettings = {
  pageSize: "a4" | "a5" | "letter"; orientation: "portrait" | "landscape"; fontSize: number; headingSize: number; lineSpacing: number; margin: number; fontFamily?: "helvetica" | "times" | "courier";
  coverPage: boolean; header: boolean; footer: boolean; pageNumbers: boolean; tableOfContents: boolean; watermark: boolean; closingPage: boolean;
};
export const DEFAULT_PDF_SETTINGS: PdfSettings = { pageSize: "a4", orientation: "portrait", fontSize: 11, headingSize: 19, lineSpacing: 1.5, margin: 48, coverPage: true, header: true, footer: true, pageNumbers: true, tableOfContents: false, watermark: false, closingPage: false };
const plain = (value: string) => value.replace(/!?\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, "$1 ($2)").replace(/\*\*|__|~~|`|\*|_/g, "");
const formatInlineLinks = (doc: jsPDF, value: string, x: number, y: number) => {
  const expression = /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g;
  let cursor = 0;
  let offset = 0;
  doc.setFont("helvetica", "normal");
  let match: RegExpExecArray | null;
  while ((match = expression.exec(value))) {
    const before = plain(value.slice(cursor, match.index));
    if (before) { doc.text(before, x + offset, y); offset += doc.getTextWidth(before); }
    const linkText = plain(match[1]);
    doc.setTextColor(53, 94, 59);
    doc.textWithLink(linkText, x + offset, y, { url: match[2] });
    offset += doc.getTextWidth(linkText);
    doc.setTextColor(36, 59, 45);
    cursor = match.index + match[0].length;
  }
  const tail = plain(value.slice(cursor));
  if (tail) doc.text(tail, x + offset, y);
};

export function generateResourcePdf(input: { title: string; subtitle?: string | null; author?: string | null; markdown: string; template: PdfTemplate; settings: PdfSettings; coverImage?: string; images?: Record<string, string>; imageCaptions?: Record<string, string>; logo?: string }) {
  const { title, subtitle, author, markdown, settings } = input;
  const font = settings.fontFamily || "helvetica";
  const doc = new jsPDF({ unit: "pt", format: settings.pageSize, orientation: settings.orientation });
  const width = doc.internal.pageSize.getWidth(); const height = doc.internal.pageSize.getHeight(); const margin = Math.min(Math.max(settings.margin, 24), width / 4); const contentWidth = width - margin * 2;
  const green: [number, number, number] = [53, 94, 59]; const ink: [number, number, number] = [36, 59, 45]; const muted: [number, number, number] = [120, 134, 117];
  const blocks = parseResourceMarkdown(markdown); const headings = blocks.filter((block) => block.type === "heading"); let y = margin;
  const destinations = new Map<number, number>(); const tocLinks: Array<{ index: number; x: number; y: number; label: string }> = [];
  const pageHeader = (pageTitle = title) => { if (!settings.header) return; if (input.logo) { try { const logo = doc.getImageProperties(input.logo); const logoScale = Math.min(34 / logo.width, 34 / logo.height); doc.addImage(input.logo, logo.fileType, margin, 12, logo.width * logoScale, logo.height * logoScale, undefined, "MEDIUM"); } catch { /* Optional logo omitted. */ } } doc.setFont(font, "bold"); doc.setFontSize(8); doc.setTextColor(...green); doc.text(`SAMACHITTA  ·  ${pageTitle.slice(0, 72)}`, margin + (input.logo ? 42 : 0), 25); doc.setDrawColor(225, 233, 220); doc.line(margin, 34, width - margin, 34); };
  const pageFooter = (page: number) => { if (!settings.footer && !settings.pageNumbers) return; doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...muted); const text = `${settings.footer ? "www.samachitta.com  ·  © SamaChitta" : ""}${settings.pageNumbers ? `   ·   ${page}` : ""}`; doc.text(text, width / 2, height - 20, { align: "center" }); };
  const startPage = (pageTitle = title) => { pageHeader(pageTitle); y = margin + (settings.header ? 10 : 0); };
  const newPage = (pageTitle = title) => { pageFooter(doc.getNumberOfPages()); doc.addPage(); startPage(pageTitle); };
  const ensure = (needed: number) => { if (y + needed > height - margin) newPage(); };
  if (settings.coverPage) {
    doc.setFillColor(247, 250, 243); doc.rect(0, 0, width, height, "F"); doc.setDrawColor(...green); doc.setLineWidth(2); doc.line(margin, margin + 18, width - margin, margin + 18);
    doc.setTextColor(...green); doc.setFont("helvetica", "bold"); doc.setFontSize(12); doc.text("SAMACHITTA  ·  MINDFUL LIVING", margin + (input.logo ? 42 : 0), margin + 50);
    if (input.logo) { try { const logo = doc.getImageProperties(input.logo); const logoScale = Math.min(34 / logo.width, 34 / logo.height); doc.addImage(input.logo, logo.fileType, margin, margin + 24, logo.width * logoScale, logo.height * logoScale, undefined, "MEDIUM"); } catch { /* Optional logo omitted. */ } }
    if (input.coverImage) { try { const image = doc.getImageProperties(input.coverImage); const scale = Math.min(contentWidth / image.width, 150 / image.height); doc.addImage(input.coverImage, image.fileType, margin + (contentWidth - image.width * scale) / 2, margin + 75, image.width * scale, image.height * scale, undefined, "MEDIUM"); } catch { /* Optional unsupported cover image is omitted. */ } }
    doc.setFont(font, "bold"); doc.setTextColor(...ink); doc.setFontSize(30); const titleLines = doc.splitTextToSize(title, contentWidth); doc.text(titleLines, margin, height * 0.38); let coverY = height * 0.38 + titleLines.length * 38;
    if (subtitle) { doc.setFont(font, "normal"); doc.setFontSize(16); doc.setTextColor(...green); const lines = doc.splitTextToSize(subtitle, contentWidth); doc.text(lines, margin, coverY); coverY += lines.length * 21 + 18; }
    if (author) { doc.setFontSize(11); doc.setTextColor(...muted); doc.text(`A guide by ${author}`, margin, coverY + 10); }
    doc.setFontSize(9); doc.text("www.samachitta.com", margin, height - margin); doc.addPage(); startPage();
  } else startPage();
  if (settings.tableOfContents && headings.length) {
    pageHeader("Contents"); y = margin + (settings.header ? 10 : 0); doc.setFont("helvetica", "bold"); doc.setFontSize(20); doc.setTextColor(...green); doc.text("Contents", margin, y); y += 28; doc.setFont("helvetica", "normal"); doc.setFontSize(settings.fontSize); doc.setTextColor(...ink);
    for (const [index, heading] of headings.entries()) { ensure(22); const label = plain(heading.text || ""); const x = margin + Math.max(0, (heading.level || 1) - 1) * 12; tocLinks.push({ index, x, y, label }); doc.text(label, x, y); doc.setTextColor(...muted); doc.text(String(index + 1), width - margin, y, { align: "right" }); doc.setTextColor(...ink); y += 20; }
    newPage("Contents");
  }
  for (const block of blocks) {
    if (block.type === "pagebreak") { newPage(); continue; }
    if (block.type === "rule") { ensure(20); doc.setDrawColor(...green); doc.line(margin, y, width - margin, y); y += 18; continue; }
    if (block.type === "heading") { const level = block.level || 2; const size = Math.max(12, settings.headingSize - (level - 1) * 2); const lines = doc.splitTextToSize(plain(block.text || ""), contentWidth); ensure(lines.length * size * 1.3 + 16); const headingIndex = headings.indexOf(block); destinations.set(headingIndex, doc.getNumberOfPages()); y += 7; doc.setFont(font, "bold"); doc.setFontSize(size); doc.setTextColor(...green); doc.text(lines, margin, y); y += lines.length * size * 1.3 + 9; continue; }
    if (block.type === "table") { const rows = block.rows || []; const cellW = contentWidth / Math.max(1, rows[0]?.length || 1); for (const [ri, row] of rows.entries()) { const cells = row.map((cell) => doc.splitTextToSize(plain(cell), cellW - 12)); const rowH = Math.max(25, ...cells.map((cell) => cell.length * 12 + 10)); ensure(rowH); let x = margin; for (const cell of cells) { if (ri === 0) { doc.setFillColor(247, 250, 243); doc.rect(x, y - 14, cellW, rowH, "F"); } doc.setDrawColor(225, 233, 220); doc.rect(x, y - 14, cellW, rowH); doc.setFont("helvetica", ri === 0 ? "bold" : "normal"); doc.setFontSize(settings.fontSize - 1); doc.setTextColor(...ink); doc.text(cell, x + 6, y); x += cellW; } y += rowH; } y += 8; continue; }
    if (block.type === "image") { const imageData = input.images?.[block.src || ""]; if (imageData) { ensure(140); try { const image = doc.getImageProperties(imageData); const scale = Math.min(contentWidth / image.width, 240 / image.height); const imageWidth = image.width * scale; const imageHeight = image.height * scale; doc.addImage(imageData, image.fileType, margin + (contentWidth - imageWidth) / 2, y, imageWidth, imageHeight, undefined, "MEDIUM"); y += imageHeight + 10; const caption = input.imageCaptions?.[block.src || ""]; if (caption) { doc.setFont("helvetica", "italic"); doc.setFontSize(9); doc.setTextColor(...muted); const captionLines = doc.splitTextToSize(caption, contentWidth); ensure(captionLines.length * 12); doc.text(captionLines, margin, y); y += captionLines.length * 12 + 8; } } catch { /* Unsupported image is omitted safely. */ } } continue; }
    const raw = block.text || ""; const body = block.type === "list" ? `•  ${raw}` : raw; doc.setFont(block.type === "code" ? "courier" : font, "normal"); doc.setFontSize(block.type === "code" ? settings.fontSize - 1 : settings.fontSize); doc.setTextColor(...(block.type === "quote" ? green : ink));
    const indent = block.type === "quote" ? 14 : block.type === "list" ? 12 : 0; const lines = doc.splitTextToSize(plain(body), contentWidth - indent); const lineHeight = settings.fontSize * settings.lineSpacing; ensure(lines.length * lineHeight + 10);
    if (block.type === "quote") { doc.setDrawColor(...green); doc.setLineWidth(2); doc.line(margin, y - 10, margin, y + lines.length * lineHeight); }
    if (block.type === "paragraph" && /\[[^\]]+\]\(https?:\/\//.test(raw) && lines.length === 1) formatInlineLinks(doc, raw, margin + indent, y); else doc.text(lines, margin + indent, y);
    y += lines.length * lineHeight + 10;
  }
  if (settings.closingPage) { newPage(); doc.setTextColor(...green); doc.setFont("helvetica", "bold"); doc.setFontSize(22); doc.text("Thank you for being here.", width / 2, height * 0.4, { align: "center" }); doc.setFont("helvetica", "normal"); doc.setFontSize(12); const linkText = "Explore more free resources at www.samachitta.com"; doc.textWithLink(linkText, width / 2 - doc.getTextWidth(linkText) / 2, height * 0.4 + 30, { url: "https://www.samachitta.com/free-resources" }); }
  for (const link of tocLinks) { const pageNumber = destinations.get(link.index); if (pageNumber) doc.textWithLink(link.label, link.x, link.y, { pageNumber }); }
  pageFooter(doc.getNumberOfPages());
  return { buffer: Buffer.from(doc.output("arraybuffer")), pageCount: doc.getNumberOfPages() };
}
