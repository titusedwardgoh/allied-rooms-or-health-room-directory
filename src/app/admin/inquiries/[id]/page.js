import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/adminAuth";
import { formatAUDFromCents, listingTitle } from "@/lib/format";
import { displaySuburbName } from "@/lib/locations";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { formatLeadDate, leadCategory } from "@/app/admin/lead-utils";
import AdminInquiryFollowupForm from "@/components/admin/AdminInquiryFollowupForm";
import MarkAdminItemSeen from "@/components/admin/MarkAdminItemSeen";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Inquiry",
  robots: { index: false, follow: false },
};

const STATUS_CLASS = {
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  sent: "border-emerald-200 bg-emerald-50 text-emerald-800",
  failed: "border-red-200 bg-red-50 text-red-800",
};

export default async function AdminInquiryPage({ params }) {
  await requireAdmin();
  const { id } = await params;
  const admin = createSupabaseAdminClient();
  if (!admin) notFound();

  const { data: inquiry, error } = await admin
    .from("inquiries")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) console.error("Admin inquiry:", error.message);
  if (!inquiry) notFound();

  let room = null;
  if (inquiry.room_slug) {
    let { data, error: roomError } = await admin
      .from("rooms")
      .select(
        "title, slug, suburb, is_published, price_per_day_cents, host:profiles(practice_name)",
      )
      .eq("slug", inquiry.room_slug)
      .maybeSingle();
    if (roomError) {
      ({ data } = await admin
        .from("rooms")
        .select("title, slug, suburb, is_published, price_per_day_cents")
        .eq("slug", inquiry.room_slug)
        .maybeSingle());
    }
    room = data;
  }

  const category = leadCategory({ ...inquiry, kind: "inquiry" });
  const roomTitle =
    listingTitle(inquiry.room_title) ||
    listingTitle(room?.title) ||
    inquiry.room_slug;
  const host = Array.isArray(room?.host) ? room.host[0] : room?.host;
  const clinicName =
    String(host?.practice_name || "").trim() || roomTitle || "";
  const suburb = displaySuburbName(room?.suburb || "");
  const status = inquiry.status || "pending";

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <MarkAdminItemSeen
        tab={inquiry.source === "listing" ? "inquiries" : "contact"}
        id={inquiry.id}
      />
      <Link
        href={
          inquiry.source === "listing"
            ? "/admin?tab=inquiries"
            : "/admin?tab=contact"
        }
        className="text-sm font-semibold text-[#0f4c45] underline-offset-2 hover:underline"
      >
        ← Back to{" "}
        {inquiry.source === "listing" ? "clinician inquiries" : "contact page"}
      </Link>

      <header className="mt-6 mb-6">
        <p className="text-xs font-bold uppercase tracking-wider text-[#0f4c45]">
          {category.label}
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-stone-900">
          {inquiry.sender_name || "Inquiry"}
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          {formatLeadDate(inquiry.created_at, true)}
        </p>
      </header>

      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${category.className}`}
          >
            {category.label}
          </span>
          <span
            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
              STATUS_CLASS[status] || STATUS_CLASS.pending
            }`}
          >
            {status}
          </span>
        </div>
        <p className="mt-2 text-sm text-stone-600">{category.description}</p>

        {inquiry.message ? (
          <div className="mt-6">
            <h2 className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Message
            </h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-stone-800">
              {inquiry.message}
            </p>
          </div>
        ) : null}

        <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-stone-100 pt-6 sm:grid-cols-2">
          <Detail label="Email">
            {inquiry.sender_email ? (
              <a
                href={`mailto:${inquiry.sender_email}`}
                className="font-medium text-[#0f4c45] underline-offset-2 hover:underline"
              >
                {inquiry.sender_email}
              </a>
            ) : (
              "—"
            )}
          </Detail>
          <Detail label="Phone">
            {inquiry.sender_phone ? (
              <a
                href={`tel:${inquiry.sender_phone}`}
                className="font-medium text-[#0f4c45] underline-offset-2 hover:underline"
              >
                {inquiry.sender_phone}
              </a>
            ) : (
              "—"
            )}
          </Detail>
          <Detail label="Topic">{inquiry.topic || "—"}</Detail>
          <Detail label="Host email">
            {inquiry.host_email ? (
              <a
                href={`mailto:${inquiry.host_email}`}
                className="font-medium text-[#0f4c45] underline-offset-2 hover:underline"
              >
                {inquiry.host_email}
              </a>
            ) : (
              "—"
            )}
          </Detail>
          <Detail label="Room">
            {inquiry.room_slug ? (
              <Link
                href={`/rooms/${inquiry.room_slug}`}
                className="font-medium text-[#0f4c45] underline-offset-2 hover:underline"
              >
                {roomTitle}
                {suburb ? ` · ${suburb}` : ""}
              </Link>
            ) : (
              roomTitle || "—"
            )}
          </Detail>
          <Detail label="Listing status">
            {room
              ? room.is_published
                ? "Active"
                : "Draft"
              : inquiry.room_slug
                ? "Listing removed"
                : "—"}
            {room?.price_per_day_cents
              ? ` · ${formatAUDFromCents(room.price_per_day_cents)} / day`
              : ""}
          </Detail>
        </dl>
      </section>

      {inquiry.source === "listing" ? (
        <div className="mt-6">
          <AdminInquiryFollowupForm
            inquiry={inquiry}
            clinicName={clinicName}
            suburb={suburb}
          />
        </div>
      ) : null}
    </main>
  );
}

function Detail({ label, children }) {
  return (
    <div>
      <dt className="text-xs font-bold uppercase tracking-wider text-stone-500">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-stone-800">{children}</dd>
    </div>
  );
}
