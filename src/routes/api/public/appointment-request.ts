import { supabaseEnv } from "@/lib/supabase-env.server";
import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

const schema = z.object({
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(3).max(40),
  date: z.string().trim().max(40).optional().default(""),
  message: z.string().trim().max(2000).optional().default(""),
  page: z.string().trim().max(200).optional().default(""),
});

// Public: website visitors send appointment requests to the admin inbox.
export const Route = createFileRoute("/api/public/appointment-request")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: z.infer<typeof schema>;
        try {
          body = schema.parse(await request.json());
        } catch {
          return Response.json({ ok: false }, { status: 400 });
        }
        const env = supabaseEnv();
        const key = env.key!;
        const sb = createClient<Database>(env.url!, key, {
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
        const { error } = await sb.from("appointment_requests").insert({
          name: body.name,
          phone: body.phone,
          preferred_date: body.date || null,
          message: body.message || null,
          page: body.page || null,
        });
        if (error) {
          console.error("appointment request insert failed", error);
          return Response.json({ ok: false }, { status: 500 });
        }
        return Response.json({ ok: true });
      },
    },
  },
});
