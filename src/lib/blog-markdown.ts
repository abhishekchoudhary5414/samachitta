function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] || character);
}

function safeMarkdownUrl(value: string) {
  const url = value.trim();
  return /^(https?:\/\/|mailto:|\/(?!\/)|#)/i.test(url) ? url : null;
}

function renderInline(markdown: string) {
  const protectedHtml: string[] = [];
  const protect = (html: string) => {
    const token = `\u0000${protectedHtml.length}\u0000`;
    protectedHtml.push(html);
    return token;
  };

  let text = markdown.replace(/`([^`]+)`/g, (_match, code: string) => protect(`<code>${escapeHtml(code)}</code>`));
  text = text.replace(/!?\[([^\]]*)\]\(([^\s)]+)(?:\s+"([^"]*)")?\)/g, (match, label: string, rawUrl: string, title: string | undefined) => {
    const url = safeMarkdownUrl(rawUrl);
    if (!url) return escapeHtml(match);
    const safeUrl = escapeHtml(url);
    if (match.startsWith("!")) {
      return protect(`<figure><img src="${safeUrl}" alt="${escapeHtml(label)}" loading="lazy" /></figure>`);
    }
    const titleAttribute = title ? ` title="${escapeHtml(title)}"` : "";
    return protect(`<a href="${safeUrl}"${titleAttribute} rel="noopener noreferrer">${escapeHtml(label)}</a>`);
  });

  text = escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/__(.+?)__/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/_(.+?)_/g, "<em>$1</em>")
    .replace(/~~(.+?)~~/g, "<s>$1</s>");

  return text.replace(/\u0000(\d+)\u0000/g, (_match, index: string) => protectedHtml[Number(index)] || "");
}

/** Convert the supported Markdown subset to escaped, editor-ready HTML. */
export function blogMarkdownToHtml(markdown: string) {
  const lines = markdown.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split("\n");
  const output: string[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) {
      index += 1;
      continue;
    }

    const fence = line.match(/^\s*```/);
    if (fence) {
      index += 1;
      const code: string[] = [];
      while (index < lines.length && !/^\s*```/.test(lines[index])) code.push(lines[index++]);
      if (index < lines.length) index += 1;
      output.push(`<pre><code>${escapeHtml(code.join("\n"))}</code></pre>`);
      continue;
    }

    const heading = line.match(/^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (heading) {
      const tag = heading[1].length <= 2 ? "h2" : "h3";
      output.push(`<${tag}>${renderInline(heading[2])}</${tag}>`);
      index += 1;
      continue;
    }

    if (/^\s{0,3}([-*_]\s*){3,}$/.test(line)) {
      output.push("<hr />");
      index += 1;
      continue;
    }

    const unordered = line.match(/^\s*[-*+]\s+(.+)$/);
    const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (unordered || ordered) {
      const tag = unordered ? "ul" : "ol";
      const items: string[] = [];
      while (index < lines.length) {
        const item = tag === "ul" ? lines[index].match(/^\s*[-*+]\s+(.+)$/) : lines[index].match(/^\s*\d+[.)]\s+(.+)$/);
        if (!item) break;
        items.push(`<li>${renderInline(item[1])}</li>`);
        index += 1;
      }
      output.push(`<${tag}>${items.join("")}</${tag}>`);
      continue;
    }

    if (/^\s*&gt;?\s*>/.test(line) || /^\s*>\s?/.test(line)) {
      const quote: string[] = [];
      while (index < lines.length && /^\s*>\s?/.test(lines[index])) {
        quote.push(lines[index++].replace(/^\s*>\s?/, ""));
      }
      output.push(`<blockquote><p>${quote.map(renderInline).join("<br />")}</p></blockquote>`);
      continue;
    }

    const paragraph = [line.trim()];
    index += 1;
    while (index < lines.length && lines[index].trim() && !/^\s{0,3}(?:#{1,6}\s|```|[-*+]\s|\d+[.)]\s|>\s?)/.test(lines[index]) && !/^\s{0,3}([-*_]\s*){3,}$/.test(lines[index])) {
      paragraph.push(lines[index++].trim());
    }
    output.push(`<p>${paragraph.map(renderInline).join("<br />")}</p>`);
  }

  return output.join("");
}
