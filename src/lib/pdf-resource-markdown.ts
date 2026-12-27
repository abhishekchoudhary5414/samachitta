import { parseMarkdownTable } from "./markdown-to-editor-html";

export type MarkdownBlock = { type: "heading" | "paragraph" | "list" | "quote" | "rule" | "code" | "table" | "pagebreak" | "image"; level?: number; text?: string; ordered?: boolean; rows?: string[][]; alt?: string; src?: string };

export function parseResourceMarkdown(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split("\n");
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
    const table = parseMarkdownTable(lines, i);
    if (table) {
      flush();
      blocks.push({ type: "table", rows: table.rows });
      i = table.nextIndex - 1;
      continue;
    }
    if (/^\s*(?:[-*+]\s+\[[ xX]\]\s+|[-*+]\s+|\d+[.)]\s+)/.test(line)) { flush(); const ordered = /^\s*\d/.test(line); blocks.push({ type: "list", ordered, text: line.replace(/^\s*(?:[-*+]\s+\[[ xX]\]\s+|[-*+]\s+|\d+[.)]\s+)/, (match) => /\[[xX]\]/.test(match) ? "☑ " : "") }); continue; }
    paragraph.push(line.trim());
  }
  flush();
  if (inCode && code.length) blocks.push({ type: "code", text: code.join("\n") });
  return blocks;
}

/** Serialize the safe editor DOM back to the Markdown consumed by PDF generation. */
export function resourceHtmlToMarkdown(html: string) {
  const parsed = new DOMParser().parseFromString(
    `<div>${html}</div>`,
    "text/html",
  );
  const root = parsed.body.firstElementChild;
  if (!root) return "";

  const inlineContent = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent || "";
    if (!(node instanceof Element)) return "";
    const tag = node.tagName.toLowerCase();
    if (tag === "script" || tag === "style") return "";
    if (tag === "br") return "\n";
    if (tag === "img") {
      const alt = node.getAttribute("alt") || "";
      const id = node.getAttribute("data-drive-id");
      return id ? `![${alt}](drive:${id})` : alt;
    }
    const inner = Array.from(node.childNodes, inlineContent).join("");
    if (tag === "strong" || tag === "b") return `**${inner}**`;
    if (tag === "em" || tag === "i") return `*${inner}*`;
    if (tag === "s" || tag === "del" || tag === "strike") return `~~${inner}~~`;
    if (tag === "code") return `\`${inner}\``;
    if (tag === "a") {
      const href = node.getAttribute("href") || "";
      return /^https?:\/\//i.test(href) ? `[${inner}](${href})` : inner;
    }
    return inner;
  };

  const serializeList = (list: Element, depth = 0): string[] => {
    const ordered = list.tagName.toLowerCase() === "ol";
    let itemNumber = 1;
    return Array.from(list.children)
      .filter((child) => child.tagName.toLowerCase() === "li")
      .flatMap((item) => {
        const nested = Array.from(item.children).filter((child) =>
          ["ul", "ol"].includes(child.tagName.toLowerCase()),
        );
        const ownText = Array.from(item.childNodes)
          .filter(
            (child) =>
              !(child instanceof Element) ||
              !["ul", "ol"].includes(child.tagName.toLowerCase()),
          )
          .map(inlineContent)
          .join("")
          .trim();
        const prefix = ordered ? `${itemNumber++}. ` : "- ";
        return [
          `${"  ".repeat(depth)}${prefix}${ownText}`,
          ...nested.flatMap((child) => serializeList(child, depth + 1)),
        ];
      });
  };

  const serializeBlock = (node: Node): string[] => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = (node.textContent || "").trim();
      return text ? [text] : [];
    }
    if (!(node instanceof Element)) return [];
    const tag = node.tagName.toLowerCase();
    if (tag === "script" || tag === "style") return [];
    if (/^h[1-4]$/.test(tag)) {
      return [`${"#".repeat(Number(tag[1]))} ${inlineContent(node).trim()}`];
    }
    if (tag === "p") return [inlineContent(node).trim()];
    if (tag === "ul" || tag === "ol") return serializeList(node);
    if (tag === "blockquote") {
      const quote = inlineContent(node)
        .trim()
        .split("\n")
        .map((line) => `> ${line}`)
        .join("\n");
      return [quote];
    }
    if (tag === "pre") {
      const code = node.textContent || "";
      return [`\`\`\`\n${code}\n\`\`\``];
    }
    if (tag === "hr") {
      return [node.hasAttribute("data-pagebreak") ? "<!-- pagebreak -->" : "---"];
    }
    if (tag === "table") {
      const rows = Array.from(node.querySelectorAll("tr")).map((row) =>
        Array.from(row.querySelectorAll("th, td")).map((cell) =>
          inlineContent(cell).trim().replace(/\|/g, "\\|"),
        ),
      );
      if (!rows.length) return [];
      const separator = rows[0].map(() => "---");
      return [
        `| ${rows[0].join(" | ")} |`,
        `| ${separator.join(" | ")} |`,
        ...rows.slice(1).map((row) => `| ${row.join(" | ")} |`),
      ];
    }
    if (tag === "figure" || tag === "div" || tag === "section") {
      return Array.from(node.childNodes).flatMap(serializeBlock);
    }
    if (tag === "img") {
      return [inlineContent(node)];
    }
    const text = inlineContent(node).trim();
    return text ? [text] : [];
  };

  return Array.from(root.childNodes)
    .flatMap(serializeBlock)
    .filter(Boolean)
    .join("\n\n")
    .trim();
}
