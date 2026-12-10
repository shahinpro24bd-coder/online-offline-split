import { savePublicPictureCopy } from "@/lib/website-pictures";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Eye, EyeOff, ExternalLink, Heading2, ImagePlus, List, Pencil, Plus, Search, Trash2, Video } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { slugify, youtubeVideoId, youtubeEmbedUrl, type BlogPost } from "@/lib/site-content/blog";
import { Button } from "@/components/ui/button";
import { PrivateImage } from "@/components/admin/PrivateImage";

const btn = "inline-flex items-center justify-center gap-2 rounded-md border border-border bg-background px-3 py-1.5 text-sm hover:bg-muted";
const btnAccent = "inline-flex items-center justify-center gap-2 rounded-md border border-admin-accent bg-admin-accent px-4 py-2 text-sm font-medium text-admin-accent-foreground hover:opacity-90 disabled:opacity-50";
const input = "mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground";
const heading = "font-['Teko','Oswald',sans-serif] tracking-wide";
const card = "rounded-lg border border-border bg-card p-5 shadow-sm";

type Draft = Omit<BlogPost, "id" | "published_at"> & { id?: string; published_at: string };
type Lang = "en" | "bn";
type Filter = "all" | "live" | "draft";
const EMPTY: Draft = { slug: "", title_en: "", title_bn: "", excerpt_en: "", excerpt_bn: "", body_en: "", body_bn: "", cover_image: null, gallery_images: [], youtube_url: null, published: true, published_at: "" };
const DEFAULT_COVER = "/img/page-header-medicine.webp";
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

function Step({ n, title, hint, children }: { n: number; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className={card}>
      <div className="mb-4 flex items-start gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-admin-accent text-sm font-bold text-admin-accent-foreground">{n}</span>
        <div className="min-w-0"><h3 className="font-semibold">{title}</h3>{hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}</div>
      </div>
      {children}
    </section>
  );
}

export function BlogManager() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [edit, setEdit] = useState<Draft | null>(null);
  const [lang, setLang] = useState<Lang>("en");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("blog_posts").select("*").order("published_at", { ascending: false });
    if (error) setMsg({ ok: false, text: "Could not load posts." });
    else setPosts((data ?? []) as BlogPost[]);
    setLoaded(true);
  }, []);
  useEffect(() => void load(), [load]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setEdit((d) => (d ? { ...d, [k]: v } : d));
  const today = () => new Date().toISOString().slice(0, 10);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return posts.filter((p) => (filter === "all" || (filter === "live") === p.published) && (!s || `${p.title_en} ${p.title_bn}`.toLowerCase().includes(s)));
  }, [posts, q, filter]);
  const liveCount = posts.filter((p) => p.published).length;

  async function upload(files: File[], gallery = false) {
    if (!files.length) return;
    if (files.some((file) => file.size > 5_000_000)) return setMsg({ ok: false, text: "Image is too large (maximum 5 MB per picture)." });
    if (files.some((file) => !file.type.startsWith("image/"))) return setMsg({ ok: false, text: "Please choose picture files." });
    setMsg(null);
    setBusy(true);
    try {
      for (const file of files) {
        const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
        const name = `blog-${crypto.randomUUID()}.${ext}`;
        const up = await supabase.storage.from("site-images").upload(name, file, { contentType: file.type });
        if (up.error) throw new Error("upload");
        await savePublicPictureCopy(name, file);
        const path = `/api/public/img/${name}`;
        setEdit((draft) => draft ? gallery
          ? { ...draft, gallery_images: [...(draft.gallery_images ?? []), path] }
          : { ...draft, cover_image: path } : draft);
      }
    } catch {
      setMsg({ ok: false, text: "Could not upload all pictures. Successfully uploaded pictures are kept; please retry the remaining ones." });
    } finally {
      setBusy(false);
    }
  }

  function insert(prefix: string) {
    const el = bodyRef.current;
    if (!edit || !el) return;
    const key = `body_${lang}` as const;
    const v = edit[key];
    const at = el.selectionStart;
    const lineStart = v.lastIndexOf("\n", at - 1) + 1;
    set(key, v.slice(0, lineStart) + prefix + v.slice(lineStart));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(at + prefix.length, at + prefix.length); });
  }

  async function save(publish?: boolean) {
    if (!edit) return;
    if (!edit.title_en.trim() && !edit.title_bn.trim()) return setMsg({ ok: false, text: "Please write a title (English or Bangla) in step 1." });
    const videoId = youtubeVideoId(edit.youtube_url);
    if (edit.youtube_url?.trim() && !videoId) return setMsg({ ok: false, text: "Please enter a valid YouTube video link in step 3." });
    const slug = slugify(edit.slug || edit.title_en) || `post-${Date.now().toString(36)}`;
    const published = publish ?? edit.published;
    setBusy(true);
    const date = edit.published_at || today();
    const row = { ...edit, youtube_url: videoId ? `https://www.youtube.com/watch?v=${videoId}` : null, slug, published, published_at: new Date(date.length === 10 ? `${date}T12:00:00+06:00` : date).toISOString(), updated_at: new Date().toISOString() };
    const { id, ...rest } = row;
    const res = id ? await supabase.from("blog_posts").update(rest).eq("id", id) : await supabase.from("blog_posts").insert(rest);
    setBusy(false);
    if (res.error) {
      setMsg({ ok: false, text: res.error.code === "23505" ? "Another post already uses this link name. Change the link name in step 3." : "Could not save the post." });
      return;
    }
    setMsg({ ok: true, text: published ? "✓ Published. The post is live on the Blog page (may take a few seconds)." : "✓ Saved as draft — hidden from the website." });
    setEdit(null);
    void load();
  }

  async function toggle(p: BlogPost) {
    const { error } = await supabase.from("blog_posts").update({ published: !p.published, updated_at: new Date().toISOString() }).eq("id", p.id);
    if (error) setMsg({ ok: false, text: "Could not change the post." });
    else { setMsg({ ok: true, text: p.published ? "✓ Post hidden from the website." : "✓ Post is now live." }); void load(); }
  }

  async function del(p: BlogPost) {
    if (!confirm(`Delete "${p.title_en || p.title_bn}"? This cannot be undone.`)) return;
    const { error } = await supabase.from("blog_posts").delete().eq("id", p.id);
    if (error) setMsg({ ok: false, text: "Could not delete." });
    else { setMsg({ ok: true, text: "✓ Post deleted." }); void load(); }
  }

  if (edit) {
    const videoEmbed = youtubeEmbedUrl(edit.youtube_url);
    const title = edit[`title_${lang}`] || edit.title_en || edit.title_bn || "Your title appears here";
    const excerpt = edit[`excerpt_${lang}`] || edit.excerpt_en || edit.excerpt_bn || "Your short summary appears here.";
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" disabled={busy} onClick={() => setEdit(null)}><ArrowLeft className="size-4" /> All posts</Button>
          <h2 className={`${heading} mr-auto text-2xl`}>{edit.id ? "Edit post" : "Write a new post"}</h2>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${edit.published ? "bg-admin-accent text-admin-accent-foreground" : "bg-muted text-muted-foreground"}`}>{edit.published ? "Live" : "Draft"}</span>
        </div>
        {msg && !msg.ok ? <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">{msg.text}</p> : null}
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-4">
            <div className="flex gap-1 rounded-lg border border-border bg-muted p-1">
              {(["en", "bn"] as const).map((l) => (
                <button key={l} type="button" onClick={() => setLang(l)} className={`flex-1 rounded-md px-3 py-2 text-sm font-medium ${lang === l ? "bg-background shadow-sm" : "text-muted-foreground"}`}>
                  {l === "en" ? "English" : "বাংলা (Bangla)"} {edit[`title_${l}`].trim() ? "✓" : ""}
                </button>
              ))}
            </div>
            <Step n={1} title="Title & summary" hint="The summary is the short text shown on the blog card. If one language is empty, the other is shown.">
              <label className="block text-sm font-medium">Title<input className={input} value={edit[`title_${lang}`]} onChange={(e) => set(`title_${lang}`, e.target.value)} placeholder={lang === "en" ? "e.g. Eating right with diabetes" : "যেমন: ডায়াবেটিসে সঠিক খাবার"} /></label>
              <label className="mt-3 block text-sm font-medium">Short summary<textarea rows={2} className={input} value={edit[`excerpt_${lang}`]} onChange={(e) => set(`excerpt_${lang}`, e.target.value)} /></label>
            </Step>
            <Step n={2} title="Full article" hint="Leave an empty line between paragraphs. Use the buttons to add a heading or a bullet point.">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <button type="button" className={btn} onClick={() => insert("## ")}><Heading2 className="size-4" /> Heading</button>
                <button type="button" className={btn} onClick={() => insert("- ")}><List className="size-4" /> Bullet point</button>
                <span className="ml-auto text-xs text-muted-foreground">{words(edit[`body_${lang}`])} words · about {Math.max(1, Math.round(words(edit[`body_${lang}`]) / 200))} min read</span>
              </div>
              <textarea ref={bodyRef} rows={16} className={`${input} font-mono leading-relaxed`} value={edit[`body_${lang}`]} onChange={(e) => set(`body_${lang}`, e.target.value)} />
            </Step>
            <Step n={3} title="Pictures, video & settings">
              <label className="mb-4 block text-sm font-medium">YouTube video link (optional)
                <input type="url" className={input} value={edit.youtube_url ?? ""} placeholder="https://www.youtube.com/watch?v=…" onChange={(e) => set("youtube_url", e.target.value)} aria-invalid={Boolean(edit.youtube_url?.trim() && !videoEmbed)} />
              </label>
              {edit.youtube_url?.trim() && !videoEmbed ? <p role="alert" className="mb-4 text-sm text-destructive">Enter a valid YouTube video link.</p> : null}
              {videoEmbed ? <div className="mb-4 space-y-2">
                <iframe src={videoEmbed} title="YouTube video preview" className="aspect-video w-full rounded-md border-0 bg-muted" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
                <Button type="button" variant="outline" size="sm" onClick={() => set("youtube_url", null)}><Trash2 className="size-4" /> Remove video</Button>
              </div> : null}
              <div className="flex flex-wrap items-center gap-4">
                <PrivateImage src={edit.cover_image || DEFAULT_COVER} alt="Cover" className="h-24 w-40 rounded-md bg-muted object-contain" />
                <div className="flex flex-col gap-2">
                  <input ref={coverInputRef} type="file" accept="image/*" aria-label="Cover picture" className="hidden" onChange={(e) => { const files = Array.from(e.target.files ?? []); e.target.value = ""; void upload(files); }} />
                  <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => coverInputRef.current?.click()}><ImagePlus className="size-4" /> {edit.cover_image ? "Change cover picture" : "Choose cover picture"}</Button>
                  {edit.cover_image ? <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => set("cover_image", null)}>Use default picture</Button> : <span className="text-xs text-muted-foreground">No picture chosen — a default one is used.</span>}
                </div>
              </div>
              <div className="mt-5 border-t border-border pt-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium">Additional pictures ({edit.gallery_images.length})</p>
                  <input ref={galleryInputRef} type="file" accept="image/*" multiple aria-label="Additional pictures" className="hidden" onChange={(e) => { const files = Array.from(e.target.files ?? []); e.target.value = ""; void upload(files, true); }} />
                  <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => galleryInputRef.current?.click()}><ImagePlus className="size-4" /> {busy ? "Please wait…" : "Add pictures"}</Button>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {edit.gallery_images.map((path, i) => <div key={path} className="min-w-0 space-y-2">
                    <PrivateImage src={path} alt={`Additional picture ${i + 1}`} className="h-32 w-full rounded-md bg-muted object-contain" />
                    <div className="flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{i + 1}</span><Button type="button" variant="ghost" size="icon" disabled={busy} title={`Remove picture ${i + 1}`} aria-label={`Remove picture ${i + 1}`} onClick={() => set("gallery_images", edit.gallery_images.filter((_, index) => index !== i))}><Trash2 className="size-4" /></Button></div>
                  </div>)}
                </div>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium">Date<input type="date" className={input} value={edit.published_at.slice(0, 10) || today()} onChange={(e) => set("published_at", e.target.value)} /></label>
                <label className="block text-sm font-medium">Link name (optional)<input className={input} placeholder={slugify(edit.title_en) || "made from the title"} value={edit.slug} onChange={(e) => set("slug", e.target.value)} />
                  <span className="mt-1 block truncate text-xs text-muted-foreground">Address: /blog/{slugify(edit.slug || edit.title_en) || "…"}</span></label>
              </div>
            </Step>
          </div>
          <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
            <div className={card}>
              <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Card preview</p>
              <div className="overflow-hidden rounded-lg border border-border">
                <PrivateImage src={edit.cover_image || DEFAULT_COVER} alt="" className="aspect-[10/7] w-full bg-muted object-contain" />
                <div className="space-y-1 p-3"><p className="font-semibold leading-snug">{title}</p><p className="line-clamp-3 text-sm text-muted-foreground">{excerpt}</p></div>
              </div>
            </div>
            <div className={`${card} space-y-2`}>
              <button type="button" disabled={busy} className={`${btnAccent} w-full`} onClick={() => void save(true)}><Eye className="size-4" /> {busy ? "Please wait…" : edit.id && edit.published ? "Save changes" : "Publish now"}</button>
              <button type="button" disabled={busy} className={`${btn} w-full`} onClick={() => void save(false)}><EyeOff className="size-4" /> {edit.published && edit.id ? "Unpublish & save as draft" : "Save as draft"}</button>
              <Button type="button" variant="ghost" disabled={busy} className="w-full" onClick={() => setEdit(null)}>Cancel</Button>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className={`${heading} mr-auto text-2xl`}>Blog posts</h2>
        <a href="/blog.html" target="_blank" rel="noreferrer" className={btn}><ExternalLink className="size-4" /> View Blog page</a>
        <button type="button" className={btnAccent} onClick={() => { setMsg(null); setLang("en"); setEdit({ ...EMPTY, published_at: today() }); }}><Plus className="size-4" /> New post</button>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {([["all", "All posts", posts.length], ["live", "Live on website", liveCount], ["draft", "Drafts (hidden)", posts.length - liveCount]] as const).map(([k, label, n]) => (
          <button key={k} type="button" onClick={() => setFilter(k)} className={`rounded-lg border p-4 text-left ${filter === k ? "border-admin-accent bg-card shadow-sm" : "border-border bg-card/60"}`}>
            <span className="block text-2xl font-bold">{n}</span><span className="text-xs text-muted-foreground">{label}</span>
          </button>
        ))}
      </div>
      {msg ? <p className={`rounded-md border px-3 py-2 text-sm ${msg.ok ? "border-border bg-muted" : "border-destructive/40 bg-destructive/10 text-destructive"}`}>{msg.text}</p> : null}
      <label className="flex items-center gap-2 rounded-md border border-input bg-background px-3 py-2"><Search className="size-4 text-muted-foreground" /><input className="w-full bg-transparent text-sm outline-hidden" placeholder="Search posts by title…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      {!loaded ? <p className="py-6 text-center text-sm text-muted-foreground">Loading posts…</p> : posts.length === 0 ? (
        <div className={`${card} py-10 text-center`}><p className="font-medium">No posts yet</p><p className="text-sm text-muted-foreground">Click “New post” to write the first one.</p></div>
      ) : shown.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No post matches.</p>
      ) : (
        <ul className="space-y-3">
          {shown.map((p) => (
            <li key={p.id} className={`${card} grid gap-4 p-3 sm:grid-cols-[120px_minmax(0,1fr)_auto] sm:items-center`}>
              <PrivateImage src={p.cover_image || DEFAULT_COVER} alt="" className="hidden h-20 w-[120px] rounded-md object-cover sm:block" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${p.published ? "bg-admin-accent text-admin-accent-foreground" : "bg-muted text-muted-foreground"}`}>{p.published ? "Live" : "Draft"}</span>
                  <span className="text-xs text-muted-foreground">{new Date(p.published_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
                  <span className="text-xs text-muted-foreground">EN {p.title_en ? "✓" : "✗"} · BN {p.title_bn ? "✓" : "✗"}</span>
                  {youtubeVideoId(p.youtube_url) ? <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Video className="size-3" /> Video</span> : null}
                </div>
                <p className="mt-1 truncate font-medium">{p.title_en || p.title_bn}</p>
                {p.title_bn && p.title_en ? <p className="truncate text-sm text-muted-foreground">{p.title_bn}</p> : null}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" className={btn} onClick={() => { setMsg(null); setLang("en"); setEdit({ ...p, gallery_images: p.gallery_images ?? [], published_at: p.published_at.slice(0, 10) }); }}><Pencil className="size-4" /> Edit</button>
                <button type="button" className={btn} onClick={() => void toggle(p)}>{p.published ? <><EyeOff className="size-4" /> Hide</> : <><Eye className="size-4" /> Publish</>}</button>
                {p.published ? <a href={`/blog/${p.slug}`} target="_blank" rel="noreferrer" className={btn}><ExternalLink className="size-4" /> View</a> : null}
                <button type="button" className={`${btn} text-destructive`} onClick={() => void del(p)}><Trash2 className="size-4" /> Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
