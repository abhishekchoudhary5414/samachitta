import { describe, expect, it } from "vitest";
import { resourceMarkdownToHtml } from "./pdf-resource-markdown";

describe("resourceMarkdownToHtml", () => {
  it("renders headings, inline emphasis, lists, quotes, and page breaks", () => {
    const html = resourceMarkdownToHtml(
      [
        "### A mindful guide",
        "",
        "A **calm** start with *one breath*.",
        "",
        "- Notice your posture",
        "- Relax your shoulders",
        "",
        "> Take a gentle pause.",
        "",
        "<!-- pagebreak -->",
      ].join("\n"),
    );

    expect(html).toContain("<h3>A mindful guide</h3>");
    expect(html).toContain("<strong>calm</strong>");
    expect(html).toContain("<em>one breath</em>");
    expect(html).toContain(
      "<ul><li>Notice your posture</li><li>Relax your shoulders</li></ul>",
    );
    expect(html).toContain("<blockquote><p>Take a gentle pause.</p></blockquote>");
    expect(html).toContain('<hr data-pagebreak="true" />');
  });

  it("keeps unsafe markup and link schemes as text", () => {
    const html = resourceMarkdownToHtml(
      '<script>alert("no")</script>\n\n[unsafe](javascript:alert(1))',
    );

    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("<script>");
    expect(html).not.toContain('href="javascript:');
    expect(html).toContain("[unsafe](javascript:alert(1))");
  });

  it("renders attached images and tables as editable elements", () => {
    const html = resourceMarkdownToHtml(
      [
        "| Practice | Minutes |",
        "| --- | --- |",
        "| Breathing | 5 |",
        "",
        "![Meditation image](drive:drive_file_123)",
      ].join("\n"),
    );

    expect(html).toContain("<table><tbody>");
    expect(html).toContain("<th>Practice</th>");
    expect(html).toContain("<td>Breathing</td>");
    expect(html).toContain('data-drive-id="drive_file_123"');
    expect(html).toContain('alt="Meditation image"');
  });
});
