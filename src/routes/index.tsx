import { createFileRoute } from "@tanstack/react-router";
import { SITE_LOGO_URL } from "@/lib/site-content/branding";

/** Home page — rendered from the database copy of the original markup. */
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dietician Sanzida Sharmeen | Senior Clinical Dietician in Dhaka" },
      { name: "description", content: "Senior Clinical Dietician & Nutritionist in Dhaka — diabetic, kidney, onco, autism, weight and pregnancy nutrition with Dietician Sanzida Sharmeen." },
      { property: "og:title", content: "Dietician Sanzida Sharmeen | Senior Clinical Dietician in Dhaka" },
      { property: "og:description", content: "Senior Clinical Dietician & Nutritionist in Dhaka — diabetic, kidney, onco, autism, weight and pregnancy nutrition with Dietician Sanzida Sharmeen." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "preload",
        as: "image",
        href: SITE_LOGO_URL,
        fetchPriority: "high",
      },
    ],
  }),
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { renderSitePage } = await import("@/lib/site-content/render.server");
        return renderSitePage(request, "index");
      },
    },
  },
});
