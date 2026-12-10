/** Client-safe blog helpers (shared by the admin panel, the renderer and tests). */
export function slugify(input: string): string {
  return (
    (input || "")
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80)
      .replace(/-+$/g, "") || ""
  );
}

export function escapeHtml(s: string): string {
  return (s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Plain-text post body → safe HTML. Blank line = new paragraph, "## " = heading, "- " = list item. */
export function bodyToHtml(body: string): string {
  const blocks = (body || "").replace(/\r\n/g, "\n").split(/\n\s*\n/);
  const out: string[] = [];
  for (const raw of blocks) {
    const block = raw.trim();
    if (!block) continue;
    const lines = block.split("\n").map((l) => l.trim());
    if (lines.every((l) => /^[-*•]\s+/.test(l))) {
      out.push("<ul>" + lines.map((l) => `<li>${escapeHtml(l.replace(/^[-*•]\s+/, ""))}</li>`).join("") + "</ul>");
    } else if (/^#{1,3}\s+/.test(block) && lines.length === 1) {
      out.push(`<h2>${escapeHtml(block.replace(/^#{1,3}\s+/, ""))}</h2>`);
    } else {
      out.push(`<p>${lines.map(escapeHtml).join("<br>")}</p>`);
    }
  }
  return out.join("\n");
}

export type BlogPost = {
  id: string;
  slug: string;
  title_en: string;
  title_bn: string;
  excerpt_en: string;
  excerpt_bn: string;
  body_en: string;
  body_bn: string;
  cover_image: string | null;
  gallery_images: string[];
  youtube_url: string | null;
  published: boolean;
  published_at: string;
};

/** Picks the requested language, falling back to the other one when empty. */
export function pick(post: BlogPost, field: "title" | "excerpt" | "body", lang: string): string {
  const en = post[`${field}_en`];
  const bn = post[`${field}_bn`];
  return lang === "bn" ? bn || en : en || bn;
}

/** Only recognized YouTube hosts and individual 11-character video IDs are embeddable. */
export function youtubeVideoId(input: string | null | undefined): string | null {
  if (!input?.trim()) return null;
  try {
    const url = new URL(input.trim());
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.port) return null;
    const host = url.hostname.toLowerCase();
    let id: string | null = null;
    if (host === 'youtu.be') id = url.pathname.match(/^\/([^/]+)\/?$/)?.[1] ?? null;
    else if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com'].includes(host)) {
      id = url.pathname === '/watch' ? url.searchParams.get('v') : url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)\/?$/)?.[1] ?? null;
    }
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function youtubeEmbedUrl(input: string | null | undefined): string | null {
  const id = youtubeVideoId(input);
  return id ? `https://www.youtube-nocookie.com/embed/${id}?rel=0` : null;
}

/** Keep the cover first, then every distinct same-site gallery image. */
export function blogImagePaths(post: Pick<BlogPost, "cover_image" | "gallery_images">): string[] {
  return [...new Set([post.cover_image, ...(post.gallery_images ?? [])].filter((path): path is string =>
    Boolean(path && /^\/(?:img\/|media\/|api\/public\/img\/)[a-zA-Z0-9/._-]+$/.test(path) && !path.split("/").includes(".."))
  ))];
}

/** Video and pictures are independent, never alternatives. */
export function blogMedia(post: Pick<BlogPost, "cover_image" | "gallery_images" | "youtube_url">) {
  const images = blogImagePaths(post);
  return { images: images.length ? images : ["/img/page-header-medicine.webp"], video: youtubeEmbedUrl(post.youtube_url) };
}
