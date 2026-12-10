import { savePublicPictureCopy } from "@/lib/website-pictures";
import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, ImagePlus, LogOut, RotateCcw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { ADMIN_EMAIL, ensureAdminAccount } from "@/lib/admin.functions";
import { PrivateImage } from "@/components/admin/PrivateImage";

const PAGES = [
  { slug: "index", label: "Home" },
  { slug: "about", label: "About" },
  { slug: "service", label: "Services" },
  { slug: "contact", label: "Contact" },
] as const;

async function readKey<T>(key: string, fallback: T): Promise<T> {
  const { data } = await supabase.from("site_content").select("value").eq("key", key).maybeSingle();
  return (data?.value as T | undefined) ?? fallback;
}

async function writeKey(key: string, value: unknown) {
  const { error } = await supabase
    .from("site_content")
    .upsert({ key, value: value as never, updated_at: new Date().toISOString() });
  if (error) throw error;
}

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({
    links: [{ rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Teko:wght@500;600&display=swap" }],
    meta: [
      { title: "Admin Panel | Dietician Sanzida Sharmeen" },
      { name: "description", content: "Manage Dietician Sanzida Sharmeen website content, services and appointment requests." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Admin Panel | Dietician Sanzida Sharmeen" },
      { property: "og:description", content: "Manage Dietician Sanzida Sharmeen website content, services and appointment requests." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPage,
});

type Status = { tone: "idle" | "busy" | "ok" | "error"; message: string };

function AdminPage() {
  const [state, setState] = useState<"loading" | "signedOut" | "noAccess" | "admin">("loading");
  const [editing, setEditing] = useState<string | null>(null);

  const check = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) return setState("signedOut");
    const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: data.user.id, _role: "admin" });
    setState(isAdmin ? "admin" : "noAccess");
  }, []);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") setState("signedOut");
      else if (event === "SIGNED_IN") void check();
    });
    void check();
    return () => sub.subscription.unsubscribe();
  }, [check]);

  const signOut = async () => {
    await supabase.auth.signOut();
    setEditing(null);
    setState("signedOut");
  };
  if (state === "loading") return null;
  if (state === "signedOut") return <LoginScreen onSuccess={() => void check()} />;
  if (state === "noAccess")
    return (
      <div lang="en" dir="ltr" className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-muted px-4">
        <p className="text-sm">This account has no admin access.</p>
        <Button onClick={() => void signOut()}>Sign out</Button>
      </div>
    );
  if (editing)
    return <Editor initialPage={editing} onBack={() => setEditing(null)} onSignOut={() => void signOut()} />;
  return <AdminDashboard onEditPage={setEditing} onSignOut={() => void signOut()} />;
}

function LoginScreen({ onSuccess }: { onSuccess: () => void }) {
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const ensureAdmin = useServerFn(ensureAdminAccount);

  return (
    <div lang="en" dir="ltr" className="flex min-h-dvh items-center justify-center bg-muted px-4">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          const name = user.trim().toLowerCase();
          const email = name.includes("@") ? name : name === "admin" ? ADMIN_EMAIL : "";
          if (!email) {
            setBusy(false);
            setError("Wrong username or password.");
            return;
          }
          if (email === ADMIN_EMAIL) await ensureAdmin().catch(() => null);
          const { error: err } = await supabase.auth.signInWithPassword({ email, password });
          setBusy(false);
          if (err) setError("Wrong username or password.");
          else onSuccess();
        }}
        className="w-full max-w-sm rounded-xl border border-border bg-card p-6 shadow-sm"
      >
        <h1 className="text-lg font-semibold text-card-foreground">Dietician Sanzida Sharmeen Admin</h1>
        <p className="mt-1 text-sm text-muted-foreground">Sign in to manage the website.</p>

        <label className="mt-5 block text-xs font-medium text-muted-foreground">
          Username
          <input
            value={user}
            onChange={(e) => setUser(e.target.value)}
            autoComplete="username"
            className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
          />
        </label>
        <label className="mt-3 block text-xs font-medium text-muted-foreground">
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
          />
        </label>

        {error ? <p className="mt-3 text-xs text-destructive">{error}</p> : null}

        <Button type="submit" className="mt-5 w-full" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </div>
  );
}

function Editor({ onSignOut, onBack, initialPage }: { onSignOut: () => void; onBack: () => void; initialPage: string }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [page, setPage] = useState<string>(initialPage);
  const [lang, setLang] = useState<string>("en");
  const [dirty, setDirty] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Status>({ tone: "idle", message: "" });
  const [images, setImages] = useState<{ slot: string; url: string }[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const pendingSlot = useRef<string | null>(null);

  const dirtyCount = useMemo(() => Object.keys(dirty).length, [dirty]);
  const frameSrc = `/${page}.html?edit=1&lang=${lang}`;

  const saveImage = useCallback(async (slot: string, file: File) => {
    setStatus({ tone: "busy", message: "Saving image…" });
    if (file.size > 5_000_000) {
      setStatus({ tone: "error", message: "Image is too large (maximum 5 MB)." });
      return;
    }
    try {
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const name = `${slot.replace(/[^a-zA-Z0-9-]/g, "-").slice(0, 60)}-${Date.now()}.${ext}`;
      const up = await supabase.storage.from("site-images").upload(name, file, { contentType: file.type, upsert: true });
      if (up.error) throw up.error;
      await savePublicPictureCopy(name, file);
      const url = `/api/public/img/${name}`;
      const current = await readKey<Record<string, string>>("images", {});
      current[slot] = url;
      await writeKey("images", current);
      frameRef.current?.contentWindow?.postMessage(
        { source: "cms-admin", type: "image-saved", slot, url },
        "*",
      );
      setStatus({ tone: "ok", message: "Image saved. It is now live on the website." });
    } catch {
      setStatus({ tone: "error", message: "Could not save the image. Please try again." });
    }
  }, []);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      const data = event.data;
      if (!data || data.source !== "cms-editor") return;
      if (data.type === "lang-changed" && typeof data.lang === "string") {
        setLang(data.lang);
        return;
      }
      if (data.type === "images" && Array.isArray(data.images)) {
        setImages(data.images);
        return;
      }
      if (data.type === "text") {
        setDirty((prev) => ({ ...prev, [data.key]: data.value }));
      } else if (data.type === "image" && data.file instanceof File) {
        void saveImage(data.slot, data.file);
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [saveImage]);

  async function handleSave() {
    if (!dirtyCount) return;
    setStatus({ tone: "busy", message: "Saving…" });
    try {
      const key = `texts:${lang}`;
      const forLang = await readKey<Record<string, string>>(key, {});
      for (const [k, value] of Object.entries(dirty)) forLang[k] = value;
      await writeKey(key, forLang);
      setDirty({});
      setStatus({ tone: "ok", message: "Saved. Changes are live on the website." });
    } catch {
      setStatus({ tone: "error", message: "Could not save changes." });
    }
  }

  async function handleReset() {
    if (!window.confirm(`Remove all saved edits for this language (${lang === "bn" ? "Bangla" : "English"}) and restore the original text?`)) return;
    try {
      await supabase.from("site_content").delete().eq("key", `texts:${lang}`);
      setDirty({});
      setStatus({ tone: "ok", message: "Original text restored." });
      frameRef.current?.contentWindow?.location.reload();
    } catch {
      setStatus({ tone: "error", message: "Could not restore." });
    }
  }

  function switchTo(next: { page?: string; lang?: string }) {
    if (dirtyCount && !window.confirm("You have unsaved changes. Continue without saving?")) return;
    setDirty({});
    if (next.page) setPage(next.page);
    if (next.lang) setLang(next.lang);
  }

  return (
    <div lang="en" dir="ltr" className="flex h-dvh min-h-0 flex-col bg-muted">
      <header className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-card px-3 py-3 sm:px-4 lg:flex lg:flex-wrap">
        <div className="flex min-w-0 items-center gap-3">
          <Button type="button" variant="outline" size="sm" onClick={onBack}>
            ← Dashboard
          </Button>
          <select
            aria-label="Page to edit"
            value={page}
            onChange={(e) => switchTo({ page: e.target.value })}
            className="min-w-0 max-w-48 rounded-md border border-input bg-background px-2 py-1.5 text-sm text-foreground"
          >
            {PAGES.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex shrink-0 overflow-hidden rounded-md border border-input">
          {(
            [
              ["en", "English"],
              ["bn", "Bangla"],
            ] as const
          ).map(([code, label]) => (
            <Button
              key={code}
              type="button"
              variant={lang === code ? "default" : "ghost"}
              size="sm"
              onClick={() => switchTo({ lang: code })}
              className="rounded-none px-2.5"
            >
              {label}
            </Button>
          ))}
        </div>

        <span className="col-span-2 min-w-0 text-xs text-muted-foreground lg:col-auto">
          Dietician Sanzida Sharmeen · {dirtyCount ? "Unsaved changes" : "Website editor"}
        </span>

        <div className="col-span-2 flex min-w-0 flex-wrap items-center justify-end gap-2 lg:col-auto lg:ml-auto">
          {status.message ? (
            <span
              className={
                "text-xs " +
                (status.tone === "error" ? "text-destructive" : "text-muted-foreground")
              }
            >
              {status.message}
            </span>
          ) : null}
          <Button
            type="button"
            onClick={() => void handleSave()}
            disabled={!dirtyCount || status.tone === "busy"}
            size="sm"
          >
            <Save aria-hidden="true" />
            Save{dirtyCount ? ` (${dirtyCount})` : ""}
          </Button>
          <Button type="button" onClick={() => void handleReset()} variant="ghost" size="sm">
            <RotateCcw aria-hidden="true" />
            Reset
          </Button>
          <a
            href={`/${page}.html`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          >
            <ExternalLink className="size-4" aria-hidden="true" />
            View site
          </a>
          <Button
            type="button"
            onClick={onSignOut}
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
          >
            <LogOut aria-hidden="true" />
            Sign out
          </Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <iframe
          ref={frameRef}
          key={frameSrc}
          src={frameSrc}
          title="Dietician Sanzida Sharmeen website preview"
          className="min-h-0 min-w-0 flex-1 border-0 bg-background"
        />
        <aside className="hidden w-64 shrink-0 overflow-y-auto border-l border-border bg-card p-3 md:block">
          <h2 className="mb-2 text-sm font-semibold text-card-foreground">
            Images ({images.length})
          </h2>
          <ul className="space-y-3">
            {images.map((img) => (
              <li key={img.slot} className="rounded-md border border-border p-2">
                <button
                  type="button"
                  onClick={() =>
                    frameRef.current?.contentWindow?.postMessage(
                      { source: "cms-admin", type: "scroll-to", slot: img.slot },
                      "*",
                    )
                  }
                  className="block w-full"
                  title="Show on page"
                >
                  <PrivateImage src={img.url} alt={img.slot} className="h-24 w-full rounded object-cover" />
                </button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  className="mt-2 w-full"
                  disabled={status.tone === "busy"}
                  onClick={() => {
                    pendingSlot.current = img.slot;
                    fileRef.current?.click();
                  }}
                >
                  <ImagePlus aria-hidden="true" />
                  Replace image
                </Button>
              </li>
            ))}
          </ul>
        </aside>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file && pendingSlot.current) void saveImage(pendingSlot.current, file);
        }}
      />
    </div>
  );
}
