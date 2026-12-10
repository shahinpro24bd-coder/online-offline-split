<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Site content
- The public pages are the static HTML files in `src/site/`, rendered through `src/lib/site-content/` with text keyed by hash of the source string; after editing page text, regenerate `fallback.generated.json` so every key has every published language, because missing keys silently fall back to source text.
- Published languages live only in `SITE_LANGS` (`server.ts`) and must match `public/js/i18n.js` flags/names; keep page layout left-to-right and handle right-to-left scripts with per-block `unicode-bidi: plaintext`, so the design stays identical across languages.
- All images, posters and videos are self-hosted under `public/`; never reference hosting-platform CDN URLs, because the site must carry no platform branding.
- Published languages are `en` and `bn` (Bangla, flag `/img/flag-bangladesh.png`, font Hind Siliguri); Bangla text in `fallback.generated.json` must exist for every English key — the client is Bangladeshi.
- Video posters without a playable source (empty `data-yt`, no `data-reel-src`) open the client's Facebook page, because the client has no self-hosted videos yet.

## Admin panel
- `/admin` data lives in Lovable Cloud: `site_content` (keys `texts:<lang>`, `images`, `contact`), `appointment_requests`, `patients`, `appointments`, `invoices`; every write is admin-only via `has_role`, so the panel works from any device and edits reach every visitor.
- Page edits are merged server-side in `getContentSnapshot` (10 s in-memory cache, short edge cache) so saved text/images render in the HTML without changing the design.
- Uploaded images go to the private `site-images` bucket and are served through `/api/public/img/<name>` (workspace blocks public buckets; keeps URLs on the site's own domain).
- Website forms post to `/api/public/appointment-request` (validated, anon insert only with status `new`).
- Sign-in: username `admin` maps to `ADMIN_EMAIL` in `src/lib/admin.functions.ts`; the first admin account is created on first sign-in only while no admin exists; public sign-up is disabled.

## Blog
- Posts live in `blog_posts` (en/bn fields, `published` flag; anon reads published only, admin-only writes) and are managed in the admin "Blog" tab.
- `/blog.html` and `/blog/<slug>` use `BLOG_SHELL_SOURCE`, an internal layout excluded from the public page registry, so removing the former Videos page cannot break the Blog; post bodies are escaped by `bodyToHtml`.
- Blog markup uses `bl-*` classes styled in `public/css/blog.css` (teal palette from dieticiansanzida.com, Playfair headings, card overlapping the banner like Videos) so it matches the other pages; bump the `blog.css?v=` query when the CSS changes so visitors don't get a stale copy.
- Store optional blog videos on the post row and generate embed URLs through the shared YouTube URL parser; allowlisted hosts and validated video IDs prevent arbitrary iframe sources while preserving existing post permissions.
- Store additional blog pictures in an ordered array on the post row; resolve cover and gallery with the shared media helper and render pictures independently of video so neither hides the other.
- Enhance the server-rendered blog photo journal with `public/js/blog-gallery.js`; native dialogs and a thumbnail contact sheet provide accessible full-picture browsing without changing stored media.

## Branding
- Keep shared navigation interaction styles in `public/theme-gold.css`, loaded after the legacy homepage styles, so every public page uses the same states.
- Brand colours and logo follow dieticiansanzida.com: teal accent `#3fbbc0` (`--brand-gold*` variables in `public/theme-gold.css` keep their old names but hold the teal shades) and the "DS" emblem in `public/img/site-logo.webp` / `site-emblem.webp`; bump the `?v=` query on local CSS links when stylesheets change so visitors don't keep stale colours.
- Page copy is sourced from dieticiansanzida.com; after editing `src/site/*.html` text, regenerate `fallback.generated.json` (collectSiteContent per page, carry Bangla for every key).

## Hosting
- The site is also hosted on Vercel, which has no runtime Supabase vars or service-role key: server code reads Supabase config via `src/lib/supabase-env.server.ts` (falls back to build-inlined VITE_* values) and must not need the service-role key.
- The site-images bucket is admin-only; visitors get pictures from the `website_pictures` table copy (saved on every admin upload via `src/lib/website-pictures.ts`), readable only when referenced by saved website images or published blog posts, so Vercel needs no service-role key; public image responses must not cache revoked access.
- Blocks meant to be edited separately (e.g. the Online and Offline appointment cards) must have different source text in `src/site/*.html`, because identical text shares one key and one edit.
