import { createClient } from "@supabase/supabase-js";
import { supabaseEnv } from "@/lib/supabase-env.server";
import { createFileRoute } from "@tanstack/react-router";

// Public: serves published copies of admin-uploaded pictures; storage itself stays admin-only.
export const Route = createFileRoute("/api/public/img/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const name = params._splat ?? "";
        if (!/^[a-zA-Z0-9._-]{1,200}$/.test(name)) return new Response("Not found", { status: 404 });
        const { url, key } = supabaseEnv();
        if (!url || !key) return new Response("Not found", { status: 404 });
        const sb = createClient(url, key, {
          auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
          global: { fetch: (input, init) => {
            const headers = new Headers(init?.headers);
            if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
            headers.set("apikey", key);
            return fetch(input, { ...init, headers });
          } },
        });
        const { data, error } = await sb.from("website_pictures").select("content_type, data_base64").eq("name", name).maybeSingle();
        if (error || !data) return new Response("Not found", { status: 404 });
        return new Response(Uint8Array.from(atob(data.data_base64), (c) => c.charCodeAt(0)), {
          headers: {
            "Content-Type": data.content_type || "application/octet-stream",
            "Cache-Control": "no-store",
          },
        });
      },
    },
  },
});
