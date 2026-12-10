import { createServerFn } from "@tanstack/react-start";

export const ADMIN_EMAIL = "admin@dieticiansanzida.com";
const DEFAULT_PASSWORD = "Sanzida@Admin2026";

// Creates the first admin account once, only while no admin exists yet.
export const ensureAdminAccount = createServerFn({ method: "POST" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { count } = await supabaseAdmin
    .from("user_roles")
    .select("id", { count: "exact", head: true })
    .eq("role", "admin");
  if ((count ?? 0) > 0) return { created: false };
  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email: ADMIN_EMAIL,
    password: DEFAULT_PASSWORD,
    email_confirm: true,
  });
  let userId = data.user?.id;
  if (error || !userId) {
    const list = await supabaseAdmin.auth.admin.listUsers();
    userId = list.data.users.find((u) => u.email === ADMIN_EMAIL)?.id;
  }
  if (!userId) return { created: false };
  await supabaseAdmin.from("user_roles").insert({ user_id: userId, role: "admin" });
  return { created: true };
});
