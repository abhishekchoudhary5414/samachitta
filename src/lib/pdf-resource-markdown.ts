export type MarkdownBlock = { type: "heading" | "paragraph" | "list" | "quote" | "rule" | "code" | "table" | "pagebreak" | "image"; level?: number; text?: string; ordered?: boolean; rows?: string[][]; alt?: string; src?: string };

export function parseResourceMarkdown(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let paragraph: string[] = [];
  let code: string[] = [];
  let inCode = false;
  const flush = () => { if (paragraph.length) { blocks.push({ type: "paragraph", text: paragraph.join(" ").trim() }); paragraph = []; } };
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (/^\s*```/.test(line)) { flush(); if (inCode) blocks.push({ type: "code", text: code.join("\n") }); code = []; inCode = !inCode; continue; }
    if (inCode) { code.push(line); continue; }
    if (/^\s*<!--\s*pagebreak\s*-->\s*$/i.test(line) || /^\s*\\newpage\s*$/.test(line)) { flush(); blocks.push({ type: "pagebreak" }); continue; }
    if (!line.trim()) { flush(); continue; }
    const heading = line.match(/^\s{0,3}(#{1,4})\s+(.+?)\s*#*\s*$/);
    if (heading) { flush(); blocks.push({ type: "heading", level: heading[1].length, text: heading[2] }); continue; }
    if (/^\s*(---+|___+|\*\*\*+)\s*$/.test(line)) { flush(); blocks.push({ type: "rule" }); continue; }
    if (/^\s*>/.test(line)) { flush(); blocks.push({ type: "quote", text: line.replace(/^\s*>\s?/, "") }); continue; }
    const image = line.match(/^\s*!\[([^\]]*)\]\((drive:[^)]+)\)\s*$/);
    if (image) { flush(); blocks.push({ type: "image", alt: image[1], src: image[2].slice(6) }); continue; }
    if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1])) {
      flush(); const tableLines = [line]; i += 2;
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) { tableLines.push(lines[i]); i += 1; }
      const rows = tableLines.map((row) => row.split("|").slice(1, -1).map((cell) => cell.trim())); i -= 1; blocks.push({ type: "table", rows }); continue;
    }
    if (/^\s*(?:[-*+]\s+\[[ xX]\]\s+|[-*+]\s+|\d+[.)]\s+)/.test(line)) { flush(); const ordered = /^\s*\d/.test(line); blocks.push({ type: "list", ordered, text: line.replace(/^\s*(?:[-*+]\s+\[[ xX]\]\s+|[-*+]\s+|\d+[.)]\s+)/, (match) => /\[[xX]\]/.test(match) ? "☑ " : "") }); continue; }
    paragraph.push(line.trim());
  }
  flush();
  if (inCode && code.length) blocks.push({ type: "code", text: code.join("\n") });
  return blocks;
}
