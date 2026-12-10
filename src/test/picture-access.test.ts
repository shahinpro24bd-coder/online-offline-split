import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Live integration tests use disposable files/accounts, never existing posts.
const url = process.env["SUPABASE_URL"];
const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
const secret = process.env["SUPABASE_SERVICE_ROLE_KEY"];
const suite = url && key && secret ? describe : describe.skip;
suite("Published picture access", () => {
  const privileged = createClient(url ?? "http://localhost", secret ?? "test", { auth: { persistSession: false } });
  const visitor = createClient(url ?? "http://localhost", key ?? "test", { auth: { persistSession: false } });
  const admin = createClient(url ?? "http://localhost", key ?? "test", { auth: { persistSession: false } });
  const prefix = `security-${randomUUID()}`;
  const names = ["unused", "draft", "cover", "gallery", "website"].map(type => `${prefix}-${type}.png`);
  let userId: string | undefined;
  let insertedImageRow = false;
  const path = (type: string) => `/api/public/img/${prefix}-${type}.png`;
  beforeAll(async () => {
    const password = randomUUID();
    const email = `${prefix}@example.com`;
    const created = await privileged.auth.admin.createUser({ email, password, email_confirm: true });
    if (created.error || !created.data.user) throw new Error("Could not create security test account");
    userId = created.data.user.id;
    expect((await privileged.from("user_roles").insert({ user_id: userId, role: "admin" })).error).toBeNull();
    expect((await admin.auth.signInWithPassword({ email, password })).error).toBeNull();
    for (const name of names) {
      expect((await admin.storage.from("site-images").upload(name, new Uint8Array([1, 2, 3]), { contentType: "image/png" })).error).toBeNull();
      expect((await admin.from("website_pictures").upsert({ name, content_type: "image/png", data_base64: "AQID" })).error).toBeNull();
    }
    expect((await admin.from("blog_posts").insert([
      { slug: `${prefix}-draft`, cover_image: path("draft"), gallery_images: [], published: false },
      { slug: `${prefix}-cover`, cover_image: path("cover"), gallery_images: [], published: true },
      { slug: `${prefix}-gallery`, cover_image: null, gallery_images: [path("gallery")], published: true },
    ])).error).toBeNull();
  }, 30000);
  afterAll(async () => {
    await privileged.from("blog_posts").delete().like("slug", `${prefix}-%`);
    const current = await privileged.from("site_content").select("value").eq("key", "images").maybeSingle();
    if (current.data?.value && typeof current.data.value === "object") {
      const next = { ...current.data.value };
      delete next[prefix];
      if (insertedImageRow && Object.keys(next).length === 0) await privileged.from("site_content").delete().eq("key", "images");
      else await privileged.from("site_content").update({ value: next }).eq("key", "images");
    }
    await privileged.storage.from("site-images").remove(names);
    await privileged.from("website_pictures").delete().in("name", names);
    if (userId) await privileged.auth.admin.deleteUser(userId);
  });
  async function downloadable(type: string) {
    const name = `${prefix}-${type}.png`;
    const row = await visitor.from("website_pictures").select("name").eq("name", name).maybeSingle();
    return row.data !== null;
  }
  it("keeps storage files private from visitors", async () =>
    expect((await visitor.storage.from("site-images").download(`${prefix}-cover.png`)).data).toBeNull());
  it("denies visitors unused uploads", async () => expect(await downloadable("unused")).toBe(false));
  it("denies visitors unpublished cover pictures", async () => expect(await downloadable("draft")).toBe(false));
  it("allows visitors published cover pictures", async () => expect(await downloadable("cover")).toBe(true));
  it("allows visitors published gallery pictures", async () => expect(await downloadable("gallery")).toBe(true));
  it("allows visitors only saved website pictures", async () => {
    expect(await downloadable("website")).toBe(false);
    const existing = await admin.from("site_content").select("value").eq("key", "images").maybeSingle();
    insertedImageRow = !existing.data;
    const images = existing.data?.value && typeof existing.data.value === "object" ? existing.data.value : {};
    expect((await admin.from("site_content").upsert({ key: "images", value: { ...images, [prefix]: path("website") } })).error).toBeNull();
    expect(await downloadable("website")).toBe(true);
  });
  it("allows admins to preview private uploads", async () => {
    expect((await admin.storage.from("site-images").download(`${prefix}-unused.png`)).data).not.toBeNull();
  });
  it("revokes visitor access when a post is unpublished", async () => {
    expect((await admin.from("blog_posts").update({ published: false }).eq("slug", `${prefix}-cover`)).error).toBeNull();
    expect(await downloadable("cover")).toBe(false);
  });
});