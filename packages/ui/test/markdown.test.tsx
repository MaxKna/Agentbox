import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { copyableCode, Markdown } from "../src/markdown.tsx";

const html = (text: string, breaks = false) =>
  renderToStaticMarkup(<Markdown text={text} breaks={breaks} />);

describe("Markdown", () => {
  test("headings, emphasis, lists and code", () => {
    const out = html("## Plan\n\n- **one**\n- *two*\n\n1. a\n2. b\n\n```ts\nconst x = 1;\n```");
    expect(out).toContain('<h3 class="note-h">Plan</h3>');
    expect(out).toContain("<ul><li><strong>one</strong></li><li><em>two</em></li></ul>");
    expect(out).toContain("<ol><li>a</li><li>b</li></ol>");
    expect(out).toContain('<pre class="pre">const x = 1;</pre>');
  });

  test("tables with alignment", () => {
    const out = html("| Name | Size |\n|---|---:|\n| a | 1 |\n| b `c` | 2 |");
    expect(out).toContain("<th");
    expect(out).toContain('<td style="text-align:right">2</td>');
    expect(out).toContain("<code>c</code>");
  });

  test("breaks keeps single line breaks, notes join them", () => {
    expect(html("one\ntwo", true)).toBe("<p>one\ntwo</p>");
    expect(html("one\ntwo")).toBe("<p>one two</p>");
  });

  test("snake_case is not emphasis", () => {
    expect(html("set some_long_name now")).toBe("<p>set some_long_name now</p>");
    expect(html("an _emphasised_ word")).toBe("<p>an <em>emphasised</em> word</p>");
  });

  test("links: markdown, bare URLs, images as links, nothing else", () => {
    const out = html(
      "See [docs](https://example.com/a), https://example.com/b. ![logo](https://example.com/l.png) [x](javascript:alert(1))",
    );
    expect(out).toContain('href="https://example.com/a"');
    expect(out).toContain('href="https://example.com/b"');
    expect(out).not.toContain('href="https://example.com/b."');
    expect(out).toContain(">🖼 logo</a>");
    expect(out).not.toContain("<img");
    expect(out).not.toContain('href="javascript');
  });

  test("raw HTML stays text", () => {
    expect(html("<b>hi</b>")).toBe("<p>&lt;b&gt;hi&lt;/b&gt;</p>");
  });

  test("wiki links and tags only with a vault", () => {
    expect(html("issue #12 and [[Note]]")).toBe("<p>issue #12 and [[Note]]</p>");
    const vault = renderToStaticMarkup(
      <Markdown text="[[Note]] #tag" onLink={() => "Note.md"} onOpen={() => {}} />,
    );
    expect(vault).toContain("wikilink");
    expect(vault).toContain("chip");
  });
});

describe("code blocks", () => {
  test("copy button, language label, prompts dropped from shell blocks", () => {
    const out = html("```bash\n$ npm ci\n$ npm test\n```\n\n```ts\nconst x = 1;\n```");
    expect(out).toContain('aria-label="Copy command"');
    expect(out).toContain('aria-label="Copy code"');
    expect(out).toContain('<span class="code-lang">bash</span>');
  });

  test("copyableCode", () => {
    expect(copyableCode("$ npm ci\n$ npm test", "bash")).toBe("npm ci\nnpm test");
    expect(copyableCode("PS C:\\x> dir", "powershell")).toBe("dir");
    expect(copyableCode("$ npm ci\nadded 3 packages", "bash")).toBe("$ npm ci\nadded 3 packages");
    expect(copyableCode("$ not a prompt", "ts")).toBe("$ not a prompt");
  });
});

describe("fences", () => {
  test("a block nested with the same fence stays inside", () => {
    const src =
      "```markdown\n# Prompt\n\nLay them out:\n\n```text\nportraits/\n  hitler.webp\n```\n\n3. Format: WebP\n```\n\nafter";
    const out = html(src);
    expect(out.match(/<pre/g)?.length).toBe(1);
    expect(out).toContain("3. Format: WebP");
    expect(out).toContain("<p>after</p>");
  });
  test("longer and tilde fences, unclosed block", () => {
    expect(html("````\n```\ninner\n```\n````").match(/<pre/g)?.length).toBe(1);
    expect(html("~~~\na\n~~~\n\nb")).toContain("<p>b</p>");
    expect(html("```\nopen")).toContain("open");
  });
});
