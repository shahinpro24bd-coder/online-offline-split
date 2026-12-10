import aboutHtml from "../../site/about.html?raw";
import contactHtml from "../../site/contact.html?raw";
import indexHtml from "../../site/index.html?raw";
import serviceHtml from "../../site/service.html?raw";
import videosHtml from "../../site/videos.html?raw";

/** Retained only as the Blog layout, never a publicly addressable page. */
export const BLOG_SHELL_SOURCE = videosHtml;

export const PAGE_SOURCE: Record<string, string> = {
  index: indexHtml,
  about: aboutHtml,
  service: serviceHtml,
  contact: contactHtml,
};
