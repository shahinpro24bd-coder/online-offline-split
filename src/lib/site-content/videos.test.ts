import { describe, expect, it } from "vitest";
import { BLOG_SHELL_SOURCE, PAGE_SOURCE } from "./pages.server";
import { isPageSlug, PAGES } from "./keys";
import { renderSitePage } from "./render.server";

describe("Removed Videos page", () => {
  it("is not publicly available, with or without the HTML extension", async () => {
    expect(isPageSlug("videos")).toBe(false);
    expect(PAGES.some((page) => String(page.slug) === "videos")).toBe(false);
    expect(PAGE_SOURCE["videos"]).toBeUndefined();
    for (const path of ["/videos", "/videos.html"]) {
      const response = await renderSitePage(new Request(`https://example.com${path}`), "videos");
      expect(response.status).toBe(404);
    }
  });

  it("keeps the internal layout needed by the Blog", () => {
    expect(BLOG_SHELL_SOURCE).toContain("<!-- featured videos -->");
    expect(BLOG_SHELL_SOURCE).toContain('href="blog.html"');
  });
});

describe("Removed Appointment page", () => {
  it("is not publicly available, with or without the HTML extension", async () => {
    expect(isPageSlug("appoinment")).toBe(false);
    expect(PAGES.some((page) => String(page.slug) === "appoinment")).toBe(false);
    expect(PAGE_SOURCE["appoinment"]).toBeUndefined();
    for (const path of ["/appoinment", "/appoinment.html"]) {
      const response = await renderSitePage(new Request(`https://example.com${path}`), "appoinment");
      expect(response.status).toBe(404);
    }
  });

  it("sends every booking call to action to the contact page instead", () => {
    for (const [slug, html] of Object.entries(PAGE_SOURCE)) {
      expect(html, slug).not.toMatch(/appoinment\.html/);
    }
    expect(BLOG_SHELL_SOURCE).not.toMatch(/appoinment\.html/);
  });
});
