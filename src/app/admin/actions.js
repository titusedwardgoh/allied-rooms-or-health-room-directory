"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/adminAuth";
import { revalidateRoomCache, revalidateRoomsCache } from "@/lib/db/rooms";
import { isAdminUser } from "@/lib/isAdminUser";
import { createAuthClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { isEmail } from "@/lib/validate";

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

function cleanOutreachFields(payload) {
  const clinic_name = String(payload?.clinic_name || "").trim();
  const email = String(payload?.email || "").trim().toLowerCase();
  const suburb = String(payload?.suburb || "").trim();
  if (!clinic_name) return { error: "Enter a clinic name." };
  if (!isEmail(email)) return { error: "Enter a valid email." };
  if (!suburb) return { error: "Enter a suburb." };
  return { clinic_name, email, suburb };
}

export async function createClinicOutreach(payload) {
  await requireAdmin();
  const fields = cleanOutreachFields(payload);
  if (fields.error) return { ok: false, error: fields.error };

  const admin = createSupabaseAdminClient();
  if (!admin) return { ok: false, error: "Could not save outreach." };

  const { error } = await admin.from("clinic_outreach").insert({
    clinic_name: fields.clinic_name,
    email: fields.email,
    suburb: fields.suburb,
    responded: false,
  });

  if (error) {
    console.error("Create outreach:", error.message);
    return { ok: false, error: "Could not save outreach." };
  }

  revalidatePath("/admin");
  return { ok: true };
}

export async function updateClinicOutreach(payload) {
  await requireAdmin();
  const id = String(payload?.id || "").trim();
  if (!id) return { ok: false, error: "Missing clinic." };

  const fields = cleanOutreachFields(payload);
  if (fields.error) return { ok: false, error: fields.error };

  const admin = createSupabaseAdminClient();
  if (!admin) return { ok: false, error: "Could not update outreach." };

  const { error } = await admin
    .from("clinic_outreach")
    .update({
      clinic_name: fields.clinic_name,
      email: fields.email,
      suburb: fields.suburb,
      responded: Boolean(payload?.responded),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    console.error("Update outreach:", error.message);
    return { ok: false, error: "Could not update outreach." };
  }

  revalidatePath("/admin");
  revalidatePath(`/admin/outreach/${id}`);
  return { ok: true };
}

export async function deleteClinicOutreach(id) {
  await requireAdmin();
  const outreachId = String(id || "").trim();
  if (!outreachId) return { ok: false, error: "Missing clinic." };

  const admin = createSupabaseAdminClient();
  if (!admin) return { ok: false, error: "Could not delete outreach." };

  const { error } = await admin
    .from("clinic_outreach")
    .delete()
    .eq("id", outreachId);

  if (error) {
    console.error("Delete outreach:", error.message);
    return { ok: false, error: "Could not delete outreach." };
  }

  revalidatePath("/admin");
  redirect("/admin?tab=outreach");
}

export async function signOutAdmin() {
  const supabase = await createAuthClient();
  if (supabase) await supabase.auth.signOut();
  redirect("/admin/login");
}
