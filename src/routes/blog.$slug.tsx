import { createFileRoute } from "@tanstack/react-router";

/** One blog article: /blog/<slug> */
export const Route = createFileRoute("/blog/$slug")({
  head: ({ params }) => {
    const title = `${params.slug.replace(/-/g, " ")} | Dietician Sanzida Sharmeen Blog`;
    const description = "Nutrition articles, pictures and videos by Dietician Sanzida Sharmeen in Bangla and English.";
    return { meta: [
      { title }, { name: "description", content: description },
      { property: "og:title", content: title }, { property: "og:description", content: description },
      { property: "og:type", content: "article" }, { name: "twitter:card", content: "summary_large_image" },
    ] };
  },
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const { renderBlog } = await import("@/lib/site-content/blog.server");
        return renderBlog(request, String(params.slug));
      },
    },
  },
});
