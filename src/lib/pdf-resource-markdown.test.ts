import { describe, expect, it } from "vitest";
import { parseResourceMarkdown } from "@/lib/pdf-resource-markdown";

describe("parseResourceMarkdown", () => {
  it("parses heading levels one through four and paragraph blocks", () => {
    const blocks = parseResourceMarkdown("# One\n## Two\n### Three\n#### Four\n\nBody text");
    expect(blocks.filter((block) => block.type === "heading").map((block) => block.level)).toEqual([1, 2, 3, 4]);
    expect(blocks.at(-1)).toMatchObject({ type: "paragraph", text: "Body text" });
  });
  it("parses tables, quotes, lists, images, code fences and page breaks", () => {
    const blocks = parseResourceMarkdown(["> Quote", "- [x] Done", "1. First", "| A | B |", "| --- | --- |", "| 1 | 2 |", "![leaf](drive:file_123)", "```ts", "const a = 1", "```", "<!-- pagebreak -->"].join("\n"));
    expect(blocks.map((block) => block.type)).toEqual(["quote", "list", "list", "table", "image", "code", "pagebreak"]);
    expect(blocks[3].rows).toEqual([["A", "B"], ["1", "2"]]);
    expect(blocks[4]).toMatchObject({ alt: "leaf", src: "file_123" });
  });
});
