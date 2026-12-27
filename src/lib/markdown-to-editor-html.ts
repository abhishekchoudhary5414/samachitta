type MarkdownTarget = "blog" | "resource";

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] || character);

function splitTableRow(line: string): string[] | null {
  const trimmed = line.trim();
  if (!trimmed.includes("|")) return null;

  const cells: string[] = [];
  let cell = "";
  let index = trimmed.startsWith("|") ? 1 : 0;

  for (; index < trimmed.length; index += 1) {
    const character = trimmed[index];
    if (character === "\\" && trimmed[index + 1] === "|") {
      cell += "|";
      index += 1;
    } else if (character === "|") {
      cells.push(cell.trim());
      cell = "";
    } else {
      cell += character;
    }
  }

  if (trimmed.endsWith("|") && cell.trim() === "") {
    if (cells.length) return cells;
  }
  cells.push(cell.trim());
  return cells;
}

/** Parse a GFM-style table and return the index immediately after its rows. */
export function parseMarkdownTable(
  lines: string[],
  startIndex: number,
): { rows: string[][]; nextIndex: number } | null {
  const nextNonEmptyIndex = (index: number) => {
    while (index < lines.length && !lines[index].trim()) index += 1;
    return index;
  };
  const separatorIndex = nextNonEmptyIndex(startIndex + 1);
  if (separatorIndex >= lines.length) return null;
  const header = splitTableRow(lines[startIndex]);
  const separator = splitTableRow(lines[separatorIndex]);
  if (
    !header ||
    !separator ||
    header.length !== separator.length ||
    !separator.every((cell) => /^:?-{3,}:?$/.test(cell))
  ) {
    return null;
  }

  const rows = [header];
  let nextIndex = separatorIndex + 1;
  while (nextIndex < lines.length) {
    const rowIndex = nextNonEmptyIndex(nextIndex);
    if (rowIndex >= lines.length) break;
    const row = splitTableRow(lines[rowIndex]);
    if (!row || (rowIndex > nextIndex && row.length !== header.length)) break;
    rows.push(
      Array.from({ length: header.length }, (_, cellIndex) => row[cellIndex] || ""),
    );
    nextIndex = rowIndex + 1;
  }

  return { rows, nextIndex };
}

function safeMarkdownUrl(value: string, target: MarkdownTarget) {
  const url = value.trim();
  const allowed =
    target === "blog"
      ? /^(https?:\/\/|mailto:|\/(?!\/)|#)/i
      : /^https?:\/\//i;
  return allowed.test(url) ? url : null;
}

function renderInline(markdown: string, target: MarkdownTarget) {
  const protectedHtml: string[] = [];
  const protect = (html: string) => {
    const token = `\u0000${protectedHtml.length}\u0000`;
    protectedHtml.push(html);
    return token;
  };

  let text = markdown.replace(/`([^`]+)`/g, (_match, code: string) =>
    protect(`<code>${escapeHtml(code)}</code>`),
  );

  text = text.replace(
    /!\[([^\]]*)\]\(([^\s)]+)(?:\s+"([^"]*)")?\)/g,
    (match, alt: string, rawUrl: string) => {
      if (target === "resource") {
        const driveId = rawUrl.match(/^drive:([A-Za-z0-9_-]+)$/)?.[1];
        if (!driveId) return escapeHtml(match);
        return protect(
          `<figure><img data-drive-id="${escapeHtml(driveId)}" src="/api/free-resources/assets/${encodeURIComponent(driveId)}" alt="${escapeHtml(alt)}" /></figure>`,
        );
      }

      const url = safeMarkdownUrl(rawUrl, target);
      if (!url || !/^(https?:\/\/|\/(?!\/))/i.test(url)) {
        return escapeHtml(match);
      }
      return protect(
        `<figure><img src="${escapeHtml(url)}" alt="${escapeHtml(alt)}" loading="lazy" /></figure>`,
      );
    },
  );

  text = text.replace(
    /\[([^\]]+)\]\(([^\s)]+)(?:\s+"([^"]*)")?\)/g,
    (match, label: string, rawUrl: string, title: string | undefined) => {
      const url = safeMarkdownUrl(rawUrl, target);
      if (!url) return escapeHtml(match);
      const titleAttribute = title ? ` title="${escapeHtml(title)}"` : "";
      return protect(
        `<a href="${escapeHtml(url)}"${titleAttribute} rel="noopener noreferrer">${escapeHtml(label)}</a>`,
      );
    },
  );

  text = escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/__(.+?)__/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/_(.+?)_/g, "<em>$1</em>")
    .replace(/~~(.+?)~~/g, "<s>$1</s>");

  return text.replace(/\u0000(\d+)\u0000/g, (_match, index: string) =>
    protectedHtml[Number(index)] || "",
  );
}

function listItem(line: string, target: MarkdownTarget) {
  const unordered = line.match(/^\s*[-*+]\s+(.+)$/);
  const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);
  const match = unordered || ordered;
  if (!match) return null;

  let text = match[1];
  if (target === "resource") {
    text = text.replace(/^\[([ xX])\]\s+/, (_marker, checked: string) =>
      checked.toLowerCase() === "x" ? "☑ " : "",
    );
  }
  return { ordered: !!ordered, text };
}

function isPageBreak(line: string) {
  return (
    /^\s*<!--\s*pagebreak\s*-->\s*$/i.test(line) ||
    /^\s*\\newpage\s*$/.test(line)
  );
}

function headingMatch(line: string, target: MarkdownTarget) {
  const heading = line.match(/^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
  return heading && (target === "blog" || heading[1].length <= 4)
    ? heading
    : null;
}

function isBlockStart(lines: string[], index: number, target: MarkdownTarget) {
  const line = lines[index];
  return (
    /^\s*```/.test(line) ||
    !!headingMatch(line, target) ||
    /^\s*(?:-{3,}|_{3,}|\*{3,})\s*$/.test(line) ||
    /^\s*>/.test(line) ||
    !!listItem(line, target) ||
    !!parseMarkdownTable(lines, index) ||
    /^\s*!\[[^\]]*\]\([^)]+\)\s*$/.test(line) ||
    (target === "resource" && isPageBreak(line))
  );
}

/** Convert supported Markdown into escaped, editor-ready HTML. */
export function markdownToEditorHtml(markdown: string, target: MarkdownTarget) {
  const lines = markdown.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split("\n");
  const output: string[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) {
      index += 1;
      continue;
    }

    if (/^\s*```/.test(line)) {
      index += 1;
      const code: string[] = [];
      while (index < lines.length && !/^\s*```/.test(lines[index])) {
        code.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) index += 1;
      output.push(`<pre><code>${escapeHtml(code.join("\n"))}</code></pre>`);
      continue;
    }

    if (target === "resource" && isPageBreak(line)) {
      output.push('<hr data-pagebreak="true" />');
      index += 1;
      continue;
    }

    const heading = headingMatch(line, target);
    if (heading) {
      const level =
        target === "blog"
          ? heading[1].length <= 2
            ? 2
            : 3
          : Math.min(heading[1].length, 4);
      output.push(
        `<h${level}>${renderInline(heading[2], target)}</h${level}>`,
      );
      index += 1;
      continue;
    }

    if (/^\s*(?:-{3,}|_{3,}|\*{3,})\s*$/.test(line)) {
      output.push("<hr />");
      index += 1;
      continue;
    }

    const table = parseMarkdownTable(lines, index);
    if (table) {
      const rows = table.rows.map((row, rowIndex) => {
        const tag = rowIndex === 0 ? "th" : "td";
        return `<tr>${row.map((cell) => `<${tag}>${renderInline(cell, target)}</${tag}>`).join("")}</tr>`;
      });
      output.push(`<table><tbody>${rows.join("")}</tbody></table>`);
      index = table.nextIndex;
      continue;
    }

    if (/^\s*!\[[^\]]*\]\([^)]+\)\s*$/.test(line)) {
      output.push(renderInline(line.trim(), target));
      index += 1;
      continue;
    }

    if (/^\s*>/.test(line)) {
      const quote: string[] = [];
      while (index < lines.length && /^\s*>/.test(lines[index])) {
        quote.push(lines[index].replace(/^\s*>\s?/, ""));
        index += 1;
      }
      output.push(
        `<blockquote><p>${quote.map((item) => renderInline(item, target)).join("<br />")}</p></blockquote>`,
      );
      continue;
    }

    const firstItem = listItem(line, target);
    if (firstItem) {
      const ordered = firstItem.ordered;
      const items: string[] = [];
      while (index < lines.length) {
        const item = listItem(lines[index], target);
        if (!item || item.ordered !== ordered) break;
        items.push(`<li>${renderInline(item.text, target)}</li>`);
        index += 1;
      }
      const tag = ordered ? "ol" : "ul";
      output.push(`<${tag}>${items.join("")}</${tag}>`);
      continue;
    }

    const paragraph = [line.trim()];
    index += 1;
    while (
      index < lines.length &&
      lines[index].trim() &&
      !isBlockStart(lines, index, target)
    ) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    const separator = target === "blog" ? "<br />" : " ";
    output.push(
      `<p>${paragraph.map((part) => renderInline(part, target)).join(separator)}</p>`,
    );
  }

  return output.join("");
}
