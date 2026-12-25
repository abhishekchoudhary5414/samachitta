import { describe, expect, it } from "vitest";
import { blogMarkdownToHtml } from "@/lib/blog-markdown";

describe("blogMarkdownToHtml", () => {
  it("converts headings, paragraphs, inline styles and lists to editor HTML", () => {
    expect(blogMarkdownToHtml("# First\n\n## Second\n\nA **bold** and *calm* line.\n\n- One\n- Two\n\n1. First\n2. Second")).toBe(
      "<h2>First</h2><h2>Second</h2><p>A <strong>bold</strong> and <em>calm</em> line.</p><ul><li>One</li><li>Two</li></ul><ol><li>First</li><li>Second</li></ol>",
    );
  });

  it("escapes raw HTML and rejects unsafe links", () => {
    expect(blogMarkdownToHtml('<script>alert("x")</script>\n\n[bad](javascript:alert(1))')).toBe(
      '<p>&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;</p><p>[bad](javascript:alert(1))</p>',
    );
  });

  it("preserves fenced code as escaped text and allows safe links", () => {
    expect(blogMarkdownToHtml('```html\n<b>example</b>\n```\n\n[home](/blog)')).toBe(
      '<pre><code>&lt;b&gt;example&lt;/b&gt;</code></pre><p><a href="/blog" rel="noopener noreferrer">home</a></p>',
    );
  });
});
