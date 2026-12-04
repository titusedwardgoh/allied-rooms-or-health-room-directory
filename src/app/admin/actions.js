"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/adminAuth";
import { revalidateRoomCache, revalidateRoomsCache } from "@/lib/db/rooms";
import { isAdminUser } from "@/lib/isAdminUser";
import { createAuthClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase";

export async function signInAdmin({ email, password }) {
  const cleanEmail = String(email || "").trim();
  const cleanPassword = String(password || "");
  if (!cleanEmail || !cleanPassword) {
    return { error: "Enter your email and password." };
  }

  const supabase = await createAuthClient();
  if (!supabase) return { error: "Sign-in is not configured." };

  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password: cleanPassword,
  });

  if (error) {
    const message = String(error.message || "").toLowerCase();
    if (message.includes("confirm") || message.includes("not confirmed")) {
      return {
        error:
          "This email is not confirmed yet. In Supabase, open Authentication → Users and confirm the user.",
      };
    }
    return { error: "Invalid email or password." };
  }

  if (!isAdminUser(data.user)) {
    await supabase.auth.signOut();
    return {
      error:
        "This account does not have admin access. Confirm ADMIN_USER_ID in .env.local matches this user’s UUID, then restart npm run dev.",
    };
  }

  redirect("/admin");
}

export async function toggleRoomPublished(roomId) {
  await requireAdmin();

  const id = String(roomId || "").trim();
  if (!id) return { ok: false, error: "Missing room." };

  const admin = createSupabaseAdminClient();
  if (!admin) return { ok: false, error: "Could not update listing." };

  const { data: room, error } = await admin
    .from("rooms")
    .select("id, slug, is_published")
    .eq("id", id)
    .maybeSingle();

  if (error || !room) return { ok: false, error: "Room not found." };

  const { error: updateError } = await admin
    .from("rooms")
    .update({ is_published: !room.is_published })
    .eq("id", id);

  if (updateError) {
    console.error("Admin toggle publish:", updateError.message);
    return { ok: false, error: "Could not update listing." };
  }

  revalidateRoomsCache();
  revalidateRoomCache(room.slug);
  revalidatePath("/admin");
  return { ok: true };
}

export async function signOutAdmin() {
  const supabase = await createAuthClient();
  if (supabase) await supabase.auth.signOut();
  redirect("/admin/login");
}
