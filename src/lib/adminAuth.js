import { redirect } from "next/navigation";
import { isAdminUser } from "@/lib/isAdminUser";
import { createAuthClient } from "@/lib/supabase/server";

export async function getAuthUser() {
  const supabase = await createAuthClient();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user ?? null;
}

export async function requireAdmin() {
  const user = await getAuthUser();
  if (!isAdminUser(user)) {
    redirect("/admin/login");
  }
  return user;
}
