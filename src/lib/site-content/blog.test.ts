import { describe, expect, it } from "vitest";
import { bodyToHtml, pick, slugify, youtubeVideoId, youtubeEmbedUrl, blogImagePaths, blogMedia, type BlogPost } from "./blog";

describe("blog", () => {
  it("escapes HTML written in a post", () => {
    expect(bodyToHtml("<script>x</script>")).toBe("<p>&lt;script&gt;x&lt;/script&gt;</p>");
  });
  it("turns headings and bullet lists into markup", () => {
    expect(bodyToHtml("## Tips\n\n- a\n- b")).toBe("<h2>Tips</h2>\n<ul><li>a</li><li>b</li></ul>");
  });
  it("makes link names from titles", () => {
    expect(slugify("Healthy Weight Loss, Without Starving!")).toBe("healthy-weight-loss-without-starving");
  });
  it("shows English when the Bangla text is empty", () => {
    const p = { title_en: "Hi", title_bn: "" } as BlogPost;
    expect(pick(p, "title", "bn")).toBe("Hi");
  });
});

describe("Blog pictures and video together", () => {
  it("keeps the video and cover picture on the same post", () => {
    const media = blogMedia({ cover_image: "/img/cover.webp", gallery_images: [], youtube_url: "https://youtu.be/M7lc1UVf-VE" });
    expect(media.images).toEqual(["/img/cover.webp"]);
    expect(media.video).toBe("https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?rel=0");
  });
  it("keeps multiple pictures in order after the cover", () => {
    expect(blogImagePaths({ cover_image: "/img/cover.webp", gallery_images: ["/api/public/img/one.jpg", "/api/public/img/two.png"] }))
      .toEqual(["/img/cover.webp", "/api/public/img/one.jpg", "/api/public/img/two.png"]);
  });
  it("does not repeat the cover or permit external and unsafe image paths", () => {
    expect(blogImagePaths({ cover_image: "/img/cover.webp", gallery_images: ["/img/cover.webp", "https://example.com/pic.jpg", "/img/../secret", "//example.com/pic.jpg"] }))
      .toEqual(["/img/cover.webp"]);
  });
});

describe('YouTube video posts', () => {
  it('accepts YouTube watch and shared video links', () => {
    expect(youtubeVideoId('https://www.youtube.com/watch?v=M7lc1UVf-VE&feature=share')).toBe('M7lc1UVf-VE');
    expect(youtubeVideoId('https://youtu.be/M7lc1UVf-VE?si=shared')).toBe('M7lc1UVf-VE');
  });
  it('accepts Shorts, live and embed links', () => {
    for (const path of ['shorts', 'live', 'embed']) {
      expect(youtubeVideoId(`https://www.youtube.com/${path}/M7lc1UVf-VE`)).toBe('M7lc1UVf-VE');
    }
  });
  it('builds an embedded player URL on the website', () => {
    expect(youtubeEmbedUrl('https://youtu.be/M7lc1UVf-VE')).toBe('https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?rel=0');
  });
  it('rejects other hosts, executable links, playlists and invalid IDs', () => {
    for (const link of ['https://youtube.com.evil.test/watch?v=M7lc1UVf-VE', 'https://evil.test/M7lc1UVf-VE', 'javascript:alert(1)', 'https://www.youtube.com/playlist?list=abc', 'https://youtu.be/short', 'https://evil.test@youtube.com/watch?v=M7lc1UVf-VE']) {
      expect(youtubeVideoId(link)).toBeNull();
    }
  });
  it('keeps ordinary posts without a video', () => {
    expect(youtubeEmbedUrl(null)).toBeNull();
    expect(youtubeEmbedUrl('')).toBeNull();
  });
});
