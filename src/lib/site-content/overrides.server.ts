import { supabaseEnv } from "../supabase-env.server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

/** Edits saved from the admin panel, read from Lovable Cloud. */
export type SiteOverrides = {
  texts: Partial<Record<string, Record<string, string>>>;
  images: Record<string, string>;
  contact: Record<string, string> | null;
  version: string;
};

const EMPTY: SiteOverrides = { texts: {}, images: {}, contact: null, version: "0" };
const TTL_MS = 10_000;
let cached: { at: number; value: SiteOverrides } | null = null;

export async function getSiteOverrides(force = false): Promise<SiteOverrides> {
  if (!force && cached && Date.now() - cached.at < TTL_MS) return cached.value;
  const { url, key } = supabaseEnv();
  if (!url || !key) return EMPTY;
  try {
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
    const { data, error } = await sb.from("site_content").select("key, value, updated_at");
    if (error) throw error;
    const out: SiteOverrides = { texts: {}, images: {}, contact: null, version: "0" };
    let latest = 0;
    for (const row of data ?? []) {
      latest = Math.max(latest, new Date(row.updated_at).getTime());
      const v = row.value as Record<string, unknown>;
      if (row.key === "images") out.images = v as Record<string, string>;
      else if (row.key === "contact") out.contact = v as Record<string, string>;
      else if (row.key.startsWith("texts:")) out.texts[row.key.slice(6)] = v as Record<string, string>;
    }
    out.version = String(latest);
    cached = { at: Date.now(), value: out };
    return out;
  } catch (err) {
    console.error("Could not load site overrides", err);
    return cached?.value ?? EMPTY;
  }
}
