import { describe, expect, it } from "vitest";
import { sanitizeArticleHtml } from "./sanitize";

describe("sanitizeArticleHtml OpenSpec scenarios", () => {
  it("Scenario: XSS payload inside live article HTML is neutralized while safe prose and external links are preserved", () => {
    const dirty =
      '<p>安全正文段落</p>' +
      '<img src="x" onerror="alert(1)" />' +
      "<script>alert(2)</script>" +
      '<a href="javascript:alert(3)">危险链接</a>' +
      '<a href="https://example.com/post" style="color:red">安全外链</a>';

    const clean = sanitizeArticleHtml(dirty);
    const container = document.createElement("div");
    container.innerHTML = clean;

    expect(container.querySelector("script")).toBeNull();
    expect(clean).not.toContain("onerror");
    expect(clean).not.toContain("javascript:");
    expect(clean).not.toContain("style=");
    expect(container.textContent).toContain("安全正文段落");

    const externalLink = Array.from(container.querySelectorAll("a")).find((a) =>
      a.textContent?.includes("安全外链")
    );
    expect(externalLink?.getAttribute("href")).toBe("https://example.com/post");
    expect(externalLink?.getAttribute("target")).toBe("_blank");
    expect(externalLink?.getAttribute("rel")).toBe("noopener noreferrer");

    const neutralizedLink = Array.from(container.querySelectorAll("a")).find((a) =>
      a.textContent?.includes("危险链接")
    );
    expect(neutralizedLink?.getAttribute("href")).toBeNull();
  });
});
