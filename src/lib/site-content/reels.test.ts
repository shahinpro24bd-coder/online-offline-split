import { describe, expect, it } from "vitest";
import indexHtml from "../../site/index.html?raw";

describe("home page sections", () => {
  it("has no video journal section", () => {
    expect(indexHtml).not.toContain("id=\"video-journal\"");
    expect(indexHtml).not.toContain("The Video Journal");
    expect(indexHtml).not.toContain("data-reel-play");
    expect(indexHtml).not.toMatch(/class="[^"]*reels-section/);
    expect(indexHtml).not.toContain("/media/reels/");
  });

  it("still keeps the about and services sections", () => {
    expect(indexHtml).toContain("<!-- about -->");
    expect(indexHtml).toContain("<!-- services -->");
  });
});
