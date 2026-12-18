"use server";

import { randomUUID } from "crypto";
import { readFile } from "fs/promises";
import path from "path";
import { createElement } from "react";
import { render } from "@react-email/render";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Resend } from "resend";
import { requireAdmin } from "@/lib/adminAuth";
import { CONTACT_EMAIL } from "@/lib/contact";
import { revalidateRoomCache, revalidateRoomsCache } from "@/lib/db/rooms";
import { isAdminUser } from "@/lib/isAdminUser";
import { MAIL_FROM, SITE_URL } from "@/lib/site";
import { createAuthClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { listingTitle } from "@/lib/format";
import { displaySuburbName } from "@/lib/locations";
import { isEmail } from "@/lib/validate";
import InquiryFollowupEmail from "@/emails/InquiryFollowupEmail";
import { inquiryFollowupLetter } from "@/emails/inquiryFollowupCopy";
import OutreachEmail from "@/emails/OutreachEmail";
import { outreachLetter } from "@/emails/outreachCopy";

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

function cleanIds(ids) {
  return [
    ...new Set((Array.isArray(ids) ? ids : []).map((id) => String(id || "").trim())),
  ]
    .filter(Boolean)
    .slice(0, 300);
}

export async function setRoomsPublished(ids, isPublished) {
  await requireAdmin();
  const roomIds = cleanIds(ids);
  if (roomIds.length === 0) return { ok: false, error: "Select at least one room." };

  const admin = createSupabaseAdminClient();
  if (!admin) return { ok: false, error: "Could not update listings." };

  const { data: rooms, error: readError } = await admin
    .from("rooms")
    .select("id, slug")
    .in("id", roomIds);

  if (readError) {
    console.error("Admin bulk publish read:", readError.message);
    return { ok: false, error: "Could not update listings." };
  }

  const { error } = await admin
    .from("rooms")
    .update({ is_published: Boolean(isPublished) })
    .in("id", roomIds);

  if (error) {
    console.error("Admin bulk publish:", error.message);
    return { ok: false, error: "Could not update listings." };
  }

  revalidateRoomsCache();
  for (const room of rooms || []) {
    if (room.slug) revalidateRoomCache(room.slug);
  }
  revalidatePath("/admin");
  return { ok: true, count: roomIds.length };
}

export async function deleteInquiries(ids) {
  await requireAdmin();
  const inquiryIds = cleanIds(ids);
  if (inquiryIds.length === 0) {
    return { ok: false, error: "Select at least one inquiry." };
  }

  const admin = createSupabaseAdminClient();
  if (!admin) return { ok: false, error: "Could not delete inquiries." };

  const { error } = await admin.from("inquiries").delete().in("id", inquiryIds);
  if (error) {
    console.error("Admin bulk delete inquiries:", error.message);
    return { ok: false, error: "Could not delete inquiries." };
  }

  revalidatePath("/admin");
  return { ok: true, count: inquiryIds.length };
}

function inquiriesFollowupSchemaError(error) {
  const message = String(error?.message || "");
  if (/email_sent|responded/.test(message)) {
    return "Run supabase/inquiries-followup.sql in the Supabase SQL Editor, then try again.";
  }
  return null;
}

export async function updateInquiryFollowup(payload) {
  await requireAdmin();
  const id = String(payload?.id || "").trim();
  if (!id) return { ok: false, error: "Missing inquiry." };

  const admin = createSupabaseAdminClient();
  if (!admin) return { ok: false, error: "Could not update inquiry." };

  const { data: inquiry, error: readError } = await admin
    .from("inquiries")
    .select("id")
    .eq("id", id)
    .maybeSingle();

  if (readError) {
    console.error("Update inquiry follow-up:", readError.message);
    const schemaError = inquiriesFollowupSchemaError(readError);
    if (schemaError) return { ok: false, error: schemaError };
  }
  if (!inquiry) return { ok: false, error: "Inquiry not found." };

  const { error } = await admin
    .from("inquiries")
    .update({
      responded: Boolean(payload?.responded),
    })
    .eq("id", id);

  if (error) {
    console.error("Update inquiry follow-up:", error.message);
    return {
      ok: false,
      error: inquiriesFollowupSchemaError(error) || "Could not update inquiry.",
    };
  }

  revalidatePath("/admin");
  revalidatePath(`/admin/inquiries/${id}`);
  return { ok: true };
}

export async function sendInquiryFollowupEmail(payload) {
  await requireAdmin();
  const inquiryId = String(payload?.id || "").trim();
  if (!inquiryId) return { ok: false, error: "Missing inquiry." };

  if (!process.env.RESEND_API_KEY) {
    return { ok: false, error: "Email is not configured." };
  }

  const admin = createSupabaseAdminClient();
  if (!admin) return { ok: false, error: "Could not send email." };

  const { data: inquiry, error } = await admin
    .from("inquiries")
    .select(
      "id, sender_name, sender_email, room_title, room_slug, source, email_sent",
    )
    .eq("id", inquiryId)
    .maybeSingle();

  if (error) {
    console.error("Send inquiry follow-up:", error.message);
    const schemaError = inquiriesFollowupSchemaError(error);
    if (schemaError) return { ok: false, error: schemaError };
  }
  if (!inquiry) return { ok: false, error: "Inquiry not found." };
  if (inquiry.source !== "listing") {
    return { ok: false, error: "Follow-up emails are for clinician inquiries." };
  }

  const to = String(inquiry.sender_email || "").trim().toLowerCase();
  if (!isEmail(to)) return { ok: false, error: "This inquiry has no valid email." };

  let room = null;
  if (inquiry.room_slug) {
    let { data, error: roomError } = await admin
      .from("rooms")
      .select("title, suburb, host:profiles(practice_name)")
      .eq("slug", inquiry.room_slug)
      .maybeSingle();
    if (roomError) {
      ({ data } = await admin
        .from("rooms")
        .select("title, suburb")
        .eq("slug", inquiry.room_slug)
        .maybeSingle());
    }
    room = data;
  }
  const host = Array.isArray(room?.host) ? room.host[0] : room?.host;
  const clinicName =
    String(host?.practice_name || "").trim() ||
    listingTitle(inquiry.room_title) ||
    listingTitle(room?.title) ||
    "";
  const suburb = displaySuburbName(room?.suburb || "");

  const letter = inquiryFollowupLetter({
    senderName: inquiry.sender_name,
    clinicName,
    suburb,
    siteUrl: SITE_URL,
  });

  try {
    const html = await render(
      createElement(InquiryFollowupEmail, {
        senderName: inquiry.sender_name,
        clinicName,
        suburb,
        siteUrl: SITE_URL,
      }),
    );
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { error: sendError } = await resend.emails.send({
      from: outreachFrom(),
      to: [to],
      bcc: to === CONTACT_EMAIL ? undefined : [CONTACT_EMAIL],
      replyTo: CONTACT_EMAIL,
      subject: letter.subject,
      text: letter.text,
      html,
      headers: {
        "X-Entity-Ref-ID": randomUUID(),
      },
    });

    if (sendError) {
      console.error("Resend inquiry follow-up:", sendError);
      return { ok: false, error: "Couldn't send right now. Please try again." };
    }
  } catch (sendError) {
    console.error("Resend inquiry follow-up:", sendError);
    return { ok: false, error: "Couldn't send right now. Please try again." };
  }

  const { error: markError } = await admin
    .from("inquiries")
    .update({ email_sent: true })
    .eq("id", inquiryId);

  if (markError) {
    console.error("Mark inquiry emailed:", markError.message);
  }

  revalidatePath("/admin");
  revalidatePath(`/admin/inquiries/${inquiryId}`);
  return { ok: true, to };
}

export async function deleteRoomAlerts(ids) {
  await requireAdmin();
  const alertIds = cleanIds(ids);
  if (alertIds.length === 0) {
    return { ok: false, error: "Select at least one suburb inquiry." };
  }

  const admin = createSupabaseAdminClient();
  if (!admin) return { ok: false, error: "Could not delete suburb inquiries." };

  const { error } = await admin.from("room_alerts").delete().in("id", alertIds);
  if (error) {
    console.error("Admin bulk delete alerts:", error.message);
    return { ok: false, error: "Could not delete suburb inquiries." };
  }

  revalidatePath("/admin");
  return { ok: true, count: alertIds.length };
}

export async function deleteClinicOutreachMany(ids) {
  await requireAdmin();
  const outreachIds = cleanIds(ids);
  if (outreachIds.length === 0) {
    return { ok: false, error: "Select at least one clinic." };
  }

  const admin = createSupabaseAdminClient();
  if (!admin) return { ok: false, error: "Could not delete outreach." };

  const { error } = await admin
    .from("clinic_outreach")
    .delete()
    .in("id", outreachIds);

  if (error) {
    console.error("Admin bulk delete outreach:", error.message);
    return { ok: false, error: "Could not delete outreach." };
  }

  revalidatePath("/admin");
  return { ok: true, count: outreachIds.length };
}

function titleCaseWords(value) {
  return String(value || "")
    .trim()
    .split(/(\s+)/)
    .map((part) => {
      if (/^\s+$/.test(part)) return part;
      return part
        .split(/(-)/)
        .map((chunk) => {
          if (chunk === "-") return chunk;
          const lower = chunk.toLocaleLowerCase("en-AU");
          if (!lower) return lower;
          return lower.charAt(0).toLocaleUpperCase("en-AU") + lower.slice(1);
        })
        .join("");
    })
    .join("");
}

function cleanOutreachFields(payload) {
  const clinic_name = titleCaseWords(payload?.clinic_name);
  const email = String(payload?.email || "").trim().toLowerCase();
  const suburb = titleCaseWords(payload?.suburb);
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
    email_sent: false,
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

const SCREENSHOT_PATH = path.join(
  process.cwd(),
  "public/emails/find-a-room.jpg",
);

function outreachFrom() {
  const override = process.env.RESEND_OUTREACH_FROM?.trim();
  if (override) return override;
  const match = MAIL_FROM.match(/<([^>]+)>/);
  const address = match?.[1] || MAIL_FROM;
  return `Titus <${address}>`;
}

export async function sendOutreachEmail(payload) {
  await requireAdmin();
  const outreachId = String(payload?.id || "").trim();
  if (!outreachId) return { ok: false, error: "Missing clinic." };

  if (!process.env.RESEND_API_KEY) {
    return { ok: false, error: "Email is not configured." };
  }

  const admin = createSupabaseAdminClient();
  if (!admin) return { ok: false, error: "Could not send email." };

  const { data: clinic, error } = await admin
    .from("clinic_outreach")
    .select("id, clinic_name, email, suburb")
    .eq("id", outreachId)
    .maybeSingle();

  if (error) console.error("Send outreach:", error.message);
  if (!clinic) return { ok: false, error: "Clinic not found." };

  const fields = cleanOutreachFields({
    clinic_name: payload?.clinic_name || clinic.clinic_name,
    email: payload?.email || clinic.email,
    suburb: payload?.suburb || clinic.suburb,
  });
  if (fields.error) return { ok: false, error: fields.error };

  const letter = outreachLetter({
    clinicName: fields.clinic_name,
    suburb: fields.suburb,
    siteUrl: SITE_URL,
  });

  let screenshot = null;
  try {
    screenshot = await readFile(SCREENSHOT_PATH);
  } catch (readError) {
    console.error("Outreach screenshot:", readError);
  }
  const hasScreenshot = Boolean(screenshot);

  try {
    const html = await render(
      createElement(OutreachEmail, {
        clinicName: fields.clinic_name,
        suburb: fields.suburb,
        siteUrl: SITE_URL,
        hasScreenshot,
      }),
    );
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { error: sendError } = await resend.emails.send({
      from: outreachFrom(),
      to: [fields.email],
      bcc: fields.email === CONTACT_EMAIL ? undefined : [CONTACT_EMAIL],
      replyTo: CONTACT_EMAIL,
      subject: `Quick question re: idle room days at ${letter.name}`,
      text: letter.text,
      html,
      attachments: hasScreenshot
        ? [
            {
              filename: "preview.jpg",
              content: screenshot,
              contentType: "image/jpeg",
              contentId: "screenshot",
            },
          ]
        : [],
      headers: {
        "X-Entity-Ref-ID": randomUUID(),
      },
    });

    if (sendError) {
      console.error("Resend outreach email:", sendError);
      return { ok: false, error: "Couldn't send right now. Please try again." };
    }
  } catch (sendError) {
    console.error("Resend outreach email:", sendError);
    return { ok: false, error: "Couldn't send right now. Please try again." };
  }

  const { error: markError } = await admin
    .from("clinic_outreach")
    .update({
      email_sent: true,
      updated_at: new Date().toISOString(),
    })
    .eq("id", outreachId);

  if (markError) {
    console.error("Mark outreach emailed:", markError.message);
  }

  revalidatePath("/admin");
  revalidatePath(`/admin/outreach/${outreachId}`);
  return { ok: true, to: fields.email };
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
  revalidatePath(`/admin/outreach/${outreachId}`);
  return { ok: true };
}

export async function signOutAdmin(reason) {
  const supabase = await createAuthClient();
  if (supabase) await supabase.auth.signOut();
  redirect(reason === "idle" ? "/admin/login?idle=1" : "/admin/login");
}
