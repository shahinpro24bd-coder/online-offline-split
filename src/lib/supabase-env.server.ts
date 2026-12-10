// Server env with build-time fallback: on hosts like Vercel only the VITE_* values
// (inlined from .env at build) exist, so server code must not depend on runtime vars.
export function supabaseEnv() {
  const url = process.env["SUPABASE_URL"] || import.meta.env["VITE_SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"] || import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  return { url: url as string | undefined, key: key as string | undefined };
}
