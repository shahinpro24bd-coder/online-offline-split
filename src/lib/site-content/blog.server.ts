import { supabaseEnv } from "../supabase-env.server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { getContentSnapshot, isSiteLang, SITE_LANGS, type SiteLang } from "./server";
import { BLOG_SHELL_SOURCE } from "./pages.server";
import { renderPage } from "./transform";
import { bodyToHtml, escapeHtml, pick, youtubeEmbedUrl, blogMedia, type BlogPost } from "./blog";

const SLOT = '<div id="blog-content-slot"></div>';
const UI = {
  en: { blog: "Blog", home: "Home", read: "Read article", back: "Back to Blog", empty: "New articles are coming soon.", kicker: "Health & Nutrition Journal", heading: "Stories, tips & science for a healthier plate", intro: "Practical, evidence-based advice on diabetes, weight, heart health and everyday eating — written in plain words, in Bangla and English.", missing: "This article could not be found.", featured: "Featured story", latest: "Latest articles", min: "min read", articles: "Articles", langs: "Languages", search: "Search articles…", none: "No article matches your search.", by: "Written by", author: "Dietician Sanzida Sharmeen", role: "Senior Clinical Dietician & Nutritionist", share: "Share this article", copy: "Copy link", copied: "Link copied", more: "More to read", ctaTitle: "Want a diet plan made just for you?", ctaText: "Book a consultation and get a personal plan for your health goals.", ctaBtn: "Book Appointment", toc: "In this article", watch: "Watch video", youtube: "Watch on YouTube" },
  bn: { blog: "ব্লগ", home: "হোম", read: "লেখাটি পড়ুন", back: "ব্লগে ফিরে যান", empty: "শীঘ্রই নতুন লেখা আসছে।", kicker: "স্বাস্থ্য ও পুষ্টি জার্নাল", heading: "সুস্থ খাবারের গল্প, টিপস ও বিজ্ঞান", intro: "ডায়াবেটিস, ওজন, হার্টের স্বাস্থ্য ও প্রতিদিনের খাবার নিয়ে সহজ ভাষায় বিজ্ঞানভিত্তিক পরামর্শ — বাংলা ও ইংরেজিতে।", missing: "লেখাটি খুঁজে পাওয়া যায়নি।", featured: "বিশেষ লেখা", latest: "সাম্প্রতিক লেখা", min: "মিনিট পড়া", articles: "লেখা", langs: "ভাষা", search: "লেখা খুঁজুন…", none: "আপনার খোঁজার সাথে কোনো লেখা মেলেনি।", by: "লিখেছেন", author: "ডায়েটিশিয়ান সানজিদা শারমিন", role: "সিনিয়র ক্লিনিক্যাল ডায়েটিশিয়ান ও পুষ্টিবিদ", share: "লেখাটি শেয়ার করুন", copy: "লিংক কপি", copied: "লিংক কপি হয়েছে", more: "আরও পড়ুন", ctaTitle: "আপনার জন্য আলাদা ডায়েট প্ল্যান চান?", ctaText: "অ্যাপয়েন্টমেন্ট নিন এবং আপনার স্বাস্থ্য লক্ষ্যের জন্য ব্যক্তিগত প্ল্যান পান।", ctaBtn: "অ্যাপয়েন্টমেন্ট নিন", toc: "এই লেখায়", watch: "ভিডিও দেখুন", youtube: "ইউটিউবে দেখুন" },
} as const;

let cache: { at: number; posts: BlogPost[] } | null = null;
async function loadPosts(force: boolean): Promise<BlogPost[]> {
  if (!force && cache && Date.now() - cache.at < 10_000) return cache.posts;
  const { url, key } = supabaseEnv();
  if (!url || !key) return [];
  const sb = createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
  const { data, error } = await sb
    .from("blog_posts")
    .select("id, slug, title_en, title_bn, excerpt_en, excerpt_bn, body_en, body_bn, cover_image, gallery_images, youtube_url, published, published_at")
    .eq("published", true)
    .order("published_at", { ascending: false });
  if (error) {
    console.error("Could not load blog posts", error);
    return cache?.posts ?? [];
  }
  cache = { at: Date.now(), posts: (data ?? []) as BlogPost[] };
  return cache.posts;
}

/** Internal layout shell with its former video content replaced by blog content. */
function shellSource(): string {
  let src = BLOG_SHELL_SOURCE;
  const start = src.indexOf("<!-- featured videos -->");
  const ctaIdx = src.indexOf('<div class="container-fluid py-5">', start);
  if (start !== -1 && ctaIdx !== -1) src = src.slice(0, start) + SLOT + "\n\n" + src.slice(ctaIdx);
  src = src
    .replace('<a href="blog.html" class="nav-item nav-link">Blog</a>', '<a href="blog.html" class="nav-item nav-link active">Blog</a>')
    .replace(/<h1 class="display-1 animated slideInLeft">Videos<\/h1>/, '<h1 class="display-1 animated slideInLeft">Blog</h1>')
    .replace('<li class="breadcrumb-item active" aria-current="page">Videos</li>', '<li class="breadcrumb-item active" aria-current="page">Blog</li>')
    .replace("</head>", '<link href="/css/blog.css?v=11" rel="stylesheet"></head>');
  return src;
}

function pickLang(request: Request): SiteLang {
  const url = new URL(request.url);
  const p = url.searchParams.get("lang") || "";
  const c = request.headers.get("cookie")?.match(/(?:^|;\s*)site_lang=(en|bn)(?:;|$)/)?.[1] ?? "";
  return isSiteLang(p) ? p : isSiteLang(c) ? c : "en";
}

function fmtDate(iso: string, lang: SiteLang) {
  try {
    return new Date(iso).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dhaka" });
  } catch {
    return "";
  }
}

function readMins(post: BlogPost, lang: SiteLang) {
  const words = pick(post, "body", lang).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

function num(n: number, lang: SiteLang) {
  return lang === "bn" ? String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)] ?? d) : String(n);
}

function cover(post: BlogPost) {
  return post.cover_image && /^\/[a-zA-Z0-9/._-]+$/.test(post.cover_image) ? post.cover_image : "/img/page-header-medicine.webp";
}

export async function renderBlog(request: Request, slug: string | null): Promise<Response> {
  const url = new URL(request.url);
  const lang = pickLang(request);
  const t = UI[lang];
  const [snapshot, posts] = await Promise.all([getContentSnapshot(false), loadPosts(false)]);
  const langQ = url.searchParams.get("lang") ? `?lang=${lang}` : "";
  const videoMark = (p: BlogPost) => youtubeEmbedUrl(p.youtube_url) ? `<span class="bl-video-mark" aria-label="${t.watch}"><i class="fas fa-play" aria-hidden="true"></i></span>` : "";
  const actionLabel = (p: BlogPost) => youtubeEmbedUrl(p.youtube_url) ? t.watch : t.read;

  let content: string;
  let title: string;
  let description: string;
  let status = 200;
  let ogImage: string | null = null;

  if (slug === null) {
    title = `${t.blog} | Dietician Sanzida Sharmeen`;
    description = lang === "bn" ? "ডায়েটিশিয়ান সানজিদা শারমিনের স্বাস্থ্য ও পুষ্টি বিষয়ক লেখা।" : "Health and nutrition articles by Dietician Sanzida Sharmeen, Dhaka.";
    const meta = (p: BlogPost) =>
      `<span class="bl-meta"><span><i class="far fa-calendar-alt" aria-hidden="true"></i> ${escapeHtml(fmtDate(p.published_at, lang))}</span><span><i class="far fa-clock" aria-hidden="true"></i> ${num(readMins(p, lang), lang)} ${t.min}</span></span>`;
    const href = (p: BlogPost) => `/blog/${escapeHtml(p.slug)}${langQ}`;
    const [first, ...rest] = posts;
    const featured = first
      ? `<a class="bl-featured wow fadeInUp" href="${href(first)}" data-bl-card data-bl-text="${escapeHtml((pick(first, "title", lang) + " " + pick(first, "excerpt", lang)).toLowerCase())}">
<span class="bl-featured-img"><img src="${escapeHtml(cover(first))}" alt="${escapeHtml(pick(first, "title", lang))}" width="1200" height="800" fetchpriority="high" decoding="async"><span class="bl-badge"><i class="fas fa-star" aria-hidden="true"></i> ${t.featured}</span>${videoMark(first)}</span>
<span class="bl-featured-body">${meta(first)}<h2>${escapeHtml(pick(first, "title", lang))}</h2><p>${escapeHtml(pick(first, "excerpt", lang))}</p><span class="bl-more">${actionLabel(first)} <i class="fas fa-arrow-right" aria-hidden="true"></i></span></span></a>`
      : "";
    const cards = rest
      .map(
        (p, i) => `<a class="bl-card wow fadeInUp" data-wow-delay="${(0.1 + (i % 3) * 0.1).toFixed(1)}s" href="${href(p)}" data-bl-card data-bl-text="${escapeHtml((pick(p, "title", lang) + " " + pick(p, "excerpt", lang)).toLowerCase())}">
<span class="bl-card-img"><img loading="lazy" decoding="async" src="${escapeHtml(cover(p))}" alt="${escapeHtml(pick(p, "title", lang))}" width="800" height="560">${videoMark(p)}<span class="bl-num">${num(i + 2, lang).padStart(2, lang === "bn" ? "০" : "0")}</span></span>
<span class="bl-card-body">${meta(p)}<h3>${escapeHtml(pick(p, "title", lang))}</h3><p>${escapeHtml(pick(p, "excerpt", lang))}</p><span class="bl-more">${actionLabel(p)} <i class="fas fa-arrow-right" aria-hidden="true"></i></span></span></a>`,
      )
      .join("\n");
    const filterScript = `<script>(function(){var i=document.querySelector("[data-bl-search]");if(!i)return;var c=[].slice.call(document.querySelectorAll("[data-bl-card]"));var n=document.querySelector("[data-bl-none]");i.addEventListener("input",function(){var q=i.value.trim().toLowerCase();var shown=0;c.forEach(function(el){var ok=!q||el.getAttribute("data-bl-text").indexOf(q)!==-1;el.hidden=!ok;if(ok)shown++;});if(n)n.hidden=shown!==0;});})();</script>`;
    content = `<section class="bl-page"><div class="container">
<div class="bl-hero wow fadeInUp">
<div class="bl-hero-text"><span class="bl-kicker"><span class="bl-kicker-line"></span>${t.kicker}</span><h2 class="bl-title">${t.heading}</h2><p class="bl-intro">${t.intro}</p></div>
<div class="bl-hero-side"><ul class="bl-stats"><li><strong>${num(posts.length, lang)}</strong><span>${t.articles}</span></li><li><strong>EN · BN</strong><span>${t.langs}</span></li></ul>
${posts.length ? `<label class="bl-search"><i class="fas fa-search" aria-hidden="true"></i><input type="search" data-bl-search placeholder="${t.search}" aria-label="${t.search}"></label>` : ""}</div>
</div>
${posts.length ? `${featured}${rest.length ? `<div class="bl-section-head"><h2>${t.latest}</h2><span class="bl-section-line"></span></div><div class="bl-grid">${cards}</div>` : ""}<p class="bl-empty" data-bl-none hidden>${t.none}</p>` : `<div class="bl-empty-box"><i class="fas fa-feather-alt" aria-hidden="true"></i><p class="bl-empty">${t.empty}</p></div>`}
</div></section>${filterScript}`;
  } else {
    const post = posts.find((p) => p.slug === slug);
    if (!post) {
      status = 404;
      title = `${t.blog} | Dietician Sanzida Sharmeen`;
      description = t.missing;
      content = `<section class="blog-list py-5"><div class="container text-center"><p class="blog-empty">${t.missing}</p><a class="btn btn-primary" href="/blog.html${langQ}">${t.back}</a></div></section>`;
    } else {
      const ptitle = pick(post, "title", lang);
      const media = blogMedia(post);
      const embed = media.video;
      const g = lang === "bn"
        ? { photos: "ছবির অ্যালবাম", photo: "ছবি", open: "পুরো ছবি দেখুন", close: "বন্ধ করুন", prev: "আগের ছবি", next: "পরের ছবি", video: "ভিডিও" }
        : { photos: "Photo journal", photo: "Photos", open: "View full picture", close: "Close", prev: "Previous picture", next: "Next picture", video: "Video" };
      const firstImage = escapeHtml(media.images[0] ?? cover(post));
      const count = (i: number) => `${num(i + 1, lang)} / ${num(media.images.length, lang)}`;
      const iconButton = (attr: string, label: string, icon: string) => `<button type="button" class="btn bl-gallery-icon" ${attr} aria-label="${label}" title="${label}"><i class="fas fa-${icon}" aria-hidden="true"></i></button>`;
      const arrows = media.images.length > 1 ? `${iconButton("data-gallery-prev", g.prev, "arrow-left")}${iconButton("data-gallery-next", g.next, "arrow-right")}` : "";
      const picturesHtml = `<section class="bl-photo-journal" data-bl-gallery aria-label="${g.photos}">
<div class="bl-media-heading"><span class="bl-media-symbol"><i class="far fa-images" aria-hidden="true"></i></span><h2>${g.photos}</h2><span class="bl-media-rule"></span><span class="bl-media-total">${num(media.images.length, lang)} ${g.photo}</span></div>
<div class="bl-gallery-stage"><button type="button" class="btn bl-gallery-open" data-gallery-open aria-label="${g.open}" title="${g.open}"><img data-gallery-main src="${firstImage}" alt="${escapeHtml(ptitle)} — ${num(1, lang)}" fetchpriority="high" decoding="async"><span class="bl-expand"><i class="fas fa-expand-alt" aria-hidden="true"></i></span></button></div>
<div class="bl-gallery-footer"><span class="bl-gallery-caption">${escapeHtml(ptitle)}</span><span class="bl-gallery-counter" data-gallery-count aria-live="polite">${count(0)}</span><div class="bl-gallery-navigation">${arrows}</div></div>
<div class="bl-gallery-thumbs" ${media.images.length === 1 ? "hidden" : ""}>${media.images.map((image, i) => `<button type="button" class="btn bl-gallery-thumb" data-gallery-thumb data-count="${count(i)}" aria-pressed="${i === 0}" aria-label="${g.photo} ${num(i + 1, lang)}"><img src="${escapeHtml(image)}" alt="${escapeHtml(ptitle)} — ${num(i + 1, lang)}" loading="lazy" decoding="async"><span>${num(i + 1, lang).padStart(2, lang === "bn" ? "০" : "0")}</span></button>`).join("")}</div>
<dialog class="bl-lightbox" aria-label="${g.photos}"><div class="bl-lightbox-head"><span>${g.photos}</span>${iconButton("data-gallery-close", g.close, "times")}</div><img data-gallery-full src="${firstImage}" alt="${escapeHtml(ptitle)}"><div class="bl-lightbox-footer"><span class="bl-gallery-counter" data-gallery-count>${count(0)}</span><div class="bl-gallery-navigation">${arrows}</div></div></dialog>
</section><script src="/js/blog-gallery.js?v=1" defer></script>`;
      const videoHtml = embed ? `<div class="bl-video"><iframe src="${embed}" title="${escapeHtml(ptitle)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe><a class="bl-video-link" href="https://www.youtube.com/watch?v=${embed.split('/embed/')[1]?.split('?')[0] ?? ''}" target="_blank" rel="noopener noreferrer"><i class="fab fa-youtube" aria-hidden="true"></i> ${t.youtube}</a></div>` : "";
      title = `${ptitle} | Dietician Sanzida Sharmeen`;
      description = pick(post, "excerpt", lang).slice(0, 300);
      ogImage = url.origin + cover(post);
      const related = posts.filter((p) => p.slug !== post.slug).slice(0, 3);
      const shareUrl = encodeURIComponent(`${url.origin}/blog/${post.slug}`);
      const relatedHtml = related.length
        ? `<section class="bl-related"><div class="bl-section-head"><h2>${t.more}</h2><span class="bl-section-line"></span></div><div class="bl-grid">${related
            .map(
              (p) => `<a class="bl-card" href="/blog/${escapeHtml(p.slug)}${langQ}"><span class="bl-card-img"><img loading="lazy" decoding="async" src="${escapeHtml(cover(p))}" alt="${escapeHtml(pick(p, "title", lang))}" width="800" height="560">${videoMark(p)}</span><span class="bl-card-body"><span class="bl-meta"><span><i class="far fa-clock" aria-hidden="true"></i> ${num(readMins(p, lang), lang)} ${t.min}</span></span><h3>${escapeHtml(pick(p, "title", lang))}</h3><span class="bl-more">${actionLabel(p)} <i class="fas fa-arrow-right" aria-hidden="true"></i></span></span></a>`,
            )
            .join("")}</div></section>`
        : "";
      const copyScript = `<script>(function(){var b=document.querySelector("[data-bl-copy]");if(!b)return;b.addEventListener("click",function(){var u=location.origin+location.pathname;(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(function(){var s=b.querySelector("span");if(s)s.textContent=${JSON.stringify(t.copied)};}).catch(function(){});});var bar=document.querySelector("[data-bl-progress]"),art=document.querySelector(".bl-article");if(bar&&art){window.addEventListener("scroll",function(){var r=art.getBoundingClientRect();var p=Math.min(1,Math.max(0,-r.top/(r.height-innerHeight)));bar.style.transform="scaleX("+p+")";},{passive:true});}})();</script>`;
      content = `<div class="bl-progress" data-bl-progress aria-hidden="true"></div>
<article class="bl-detail"><div class="container">
<header class="bl-detail-head wow fadeInUp">
<a class="bl-back" href="/blog.html${langQ}"><i class="fas fa-arrow-left" aria-hidden="true"></i> ${t.back}</a>
<span class="bl-kicker"><span class="bl-kicker-line"></span>${t.kicker}</span>
<h1 class="bl-detail-title">${escapeHtml(ptitle)}</h1>
${pick(post, "excerpt", lang) ? `<p class="bl-detail-lead">${escapeHtml(pick(post, "excerpt", lang))}</p>` : ""}
<div class="bl-byline"><img src="/media/youtube/channel-avatar.webp" width="96" height="96" alt=""><span><strong>${t.author}</strong><span class="bl-meta"><span><i class="far fa-calendar-alt" aria-hidden="true"></i> ${escapeHtml(fmtDate(post.published_at, lang))}</span><span><i class="far fa-clock" aria-hidden="true"></i> ${num(readMins(post, lang), lang)} ${t.min}</span></span></span></div>
</header>
${embed ? `<section class="bl-video-journal"><div class="bl-media-heading"><span class="bl-media-symbol"><i class="fas fa-play" aria-hidden="true"></i></span><h2>${g.video}</h2><span class="bl-media-rule"></span><span class="bl-media-total">YouTube</span></div>${videoHtml}</section>` : ""}
${picturesHtml}
<div class="bl-detail-grid">
<div class="bl-article"><div class="bl-body">${bodyToHtml(pick(post, "body", lang))}</div></div>
<aside class="bl-aside">
<div class="bl-aside-card bl-author"><img src="/media/youtube/channel-avatar.webp" width="160" height="160" alt="${t.author}"><small>${t.by}</small><strong>${t.author}</strong><span>${t.role}</span></div>
<div class="bl-aside-card"><small>${t.share}</small><div class="bl-share">
<a href="https://www.facebook.com/sharer/sharer.php?u=${shareUrl}" target="_blank" rel="noopener noreferrer" aria-label="Facebook"><i class="fab fa-facebook-f" aria-hidden="true"></i></a>
<a href="https://wa.me/?text=${shareUrl}" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><i class="fab fa-whatsapp" aria-hidden="true"></i></a>
<button type="button" data-bl-copy><i class="fas fa-link" aria-hidden="true"></i><span>${t.copy}</span></button></div></div>
<div class="bl-aside-card bl-cta"><strong>${t.ctaTitle}</strong><p>${t.ctaText}</p><a class="bl-cta-btn" href="/contact.html${langQ}">${t.ctaBtn} <i class="fas fa-arrow-right" aria-hidden="true"></i></a></div>
</aside>
</div>
${relatedHtml}
</div></article>${copyScript}`;
    }
  }

  const bootstrap =
    `<script>window.__SITE_LANG__=${JSON.stringify(lang)};window.__SITE_LANGS__=${JSON.stringify([...SITE_LANGS])};` +
    `window.__SITE_EDIT__=false;window.__SITE_CONTACT__=${JSON.stringify(snapshot.contact ?? null).replace(/</g, "\\u003c")};</script>` +
    `<script src="/js/local-content.js" defer></script>`;
  let html = renderPage(shellSource(), { texts: snapshot.langs[lang], images: snapshot.images, editMode: false, lang, bodyScripts: bootstrap });
  html = html.replace(SLOT, content);
  // Page banner/breadcrumb label in the visitor's language.
  html = html.replace(/(<h1 class="display-1[^"]*">)[^<]*(<\/h1>)/, `$1${t.blog}$2`);
  html = html.replace(/(<li class="breadcrumb-item active" aria-current="page">)[^<]*(<\/li>)/, `$1${slug && status === 200 ? escapeHtml(pick(posts.find((p) => p.slug === slug)!, "title", lang)) : t.blog}$2`);
  html = html.replace(/(<ol class="breadcrumb[^"]*">)/, `$1`);
  html = html.replace(/<title[^>]*>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`);
  html = html.replace(/<meta name="description" content="[^"]*"/, `<meta name="description" content="${escapeHtml(description)}"`);
  const head: string[] = ['<base href="/">', '<script src="/js/speed.js"></script>'];
  const extra: string[] = [
    '<link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin /><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&display=swap" />',
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
    `<meta property="og:type" content="${slug ? "article" : "website"}">`,
  ];
  if (ogImage) extra.push(`<meta property="og:image" content="${escapeHtml(ogImage)}">`, `<meta name="twitter:image" content="${escapeHtml(ogImage)}">`, '<meta name="twitter:card" content="summary_large_image">');
  for (const code of SITE_LANGS) {
    extra.push(`<link rel="alternate" hreflang="${code}" href="${url.origin}${url.pathname}${code === "en" ? "" : `?lang=${code}`}" />`);
  }
  if (status === 404) extra.push('<meta name="robots" content="noindex">');
  html = html.replace(/<head([^>]*)>/i, `<head$1>${head.join("")}`);
  html = html.replace("</head>", extra.join("") + "</head>");
  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=10, s-maxage=10, stale-while-revalidate=60", Vary: "Cookie" },
  });
}
