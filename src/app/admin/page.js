import Link from "next/link";
import { redirect } from "next/navigation";
import { signOutAdmin } from "@/app/admin/actions";
import {
  adminLeadsHref,
  applyLeadFilters,
  formatLeadDate,
  leadCategory,
  leadHref,
  leadTargetLabel,
  parseLeadFilters,
} from "@/app/admin/lead-utils";
import AdminInquiryFilters from "@/components/admin/AdminInquiryFilters";
import AdminPublishToggle from "@/components/admin/AdminPublishToggle";
import { ChevronDown } from "lucide-react";
import { formatAUDFromCents, listingTitle } from "@/lib/format";
import { isAdminUser } from "@/lib/isAdminUser";
import { displaySuburbName } from "@/lib/locations";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { createAuthClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminPage({ searchParams }) {
  const supabase = await createAuthClient();
  const {
    data: { user },
  } = supabase
    ? await supabase.auth.getUser()
    : { data: { user: null } };

  if (!user || !isAdminUser(user)) {
    redirect("/admin/login");
  }

  const filters = parseLeadFilters(await searchParams);

  const admin = createSupabaseAdminClient();
  let rooms = [];
  let inquiryCount = 0;
  let alertCount = 0;
  let inquiries = [];
  let alerts = [];

  if (admin) {
    const [roomsRes, inquiryCountRes, inquiriesRes, alertCountRes, alertsRes] =
      await Promise.all([
        admin
          .from("rooms")
          .select(
            "id, title, slug, suburb, price_per_day_cents, is_published, created_at",
          )
          .order("created_at", { ascending: false }),
        admin.from("inquiries").select("*", { count: "exact", head: true }),
        admin
          .from("inquiries")
          .select(
            "id, created_at, sender_name, sender_email, sender_phone, topic, source, room_title, room_slug",
          )
          .order("created_at", { ascending: false })
          .limit(300),
        admin.from("room_alerts").select("*", { count: "exact", head: true }),
        admin
          .from("room_alerts")
          .select("id, created_at, email, suburb, days")
          .order("created_at", { ascending: false })
          .limit(300),
      ]);

    for (const result of [
      roomsRes,
      inquiryCountRes,
      inquiriesRes,
      alertCountRes,
      alertsRes,
    ]) {
      if (result.error) console.error("Admin fetch:", result.error.message);
    }

    rooms = roomsRes.data || [];
    inquiryCount = inquiryCountRes.count || 0;
    inquiries = inquiriesRes.data || [];
    alertCount = alertCountRes.count || 0;
    alerts = alertsRes.data || [];
  }

  const activeRooms = rooms.filter((room) => room.is_published).length;
  const activeSuburbs = new Set(
    rooms
      .filter((room) => room.is_published)
      .map((room) => String(room.suburb || "").trim().toLowerCase())
      .filter(Boolean),
  ).size;
  const totalLeads = inquiryCount + alertCount;
  const suburbBySlug = new Map(
    rooms.map((room) => [room.slug, room.suburb]),
  );

  const allLeads = [
    ...inquiries.map((row) => ({ ...row, kind: "inquiry" })),
    ...alerts.map((row) => ({
      ...row,
      kind: "alert",
      sender_name: "—",
      sender_email: row.email,
      sender_phone: "",
    })),
  ];
  const recentLeads = applyLeadFilters(allLeads, filters, suburbBySlug);
  const filtered = recentLeads.length !== allLeads.length;
  const nextDateSort = filters.sort === "oldest" ? "newest" : "oldest";
  const nextNameSort = filters.sort === "name" ? "name-desc" : "name";

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-stone-900">
            AlliedRooms Admin
          </h1>
          <p className="mt-2 text-sm text-stone-600">
            Internal platform overview, listing inventory, and clinician lead
            stream.
          </p>
        </div>
        <form action={signOutAdmin}>
          <button
            type="submit"
            className="cursor-pointer rounded-full border border-stone-200 bg-white px-4 py-2 text-sm font-semibold text-stone-700 transition hover:border-stone-300 hover:bg-stone-50"
          >
            Sign out
          </button>
        </form>
      </header>

      <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          label="Active Rooms"
          value={activeRooms}
          hint="Published sessional listings"
        />
        <MetricCard
          label="Total Inquiries"
          value={totalLeads}
          hint="Listing inquiries, contact forms, and suburb alerts"
        />
        <MetricCard
          label="Active Suburbs"
          value={activeSuburbs}
          hint="Distinct suburbs with live rooms"
        />
      </section>

      <details className="group mb-8 rounded-2xl border border-stone-200 bg-white shadow-sm">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-6 [&::-webkit-details-marker]:hidden">
          <div>
            <h2 className="text-lg font-semibold text-stone-900">
              Room Inventory
            </h2>
            <p className="mt-1 text-sm text-stone-500">
              {rooms.length} listing{rooms.length === 1 ? "" : "s"} in the
              directory.
            </p>
          </div>
          <ChevronDown
            className="size-5 shrink-0 text-stone-400 transition duration-200 group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div className="px-6 pb-6 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 text-xs font-semibold uppercase tracking-wider text-stone-500">
                <th className="py-2 pr-4 font-semibold">Room Title</th>
                <th className="py-2 pr-4 font-semibold">Suburb</th>
                <th className="py-2 pr-4 font-semibold">Day Rate</th>
                <th className="py-2 pr-4 font-semibold">Status</th>
                <th className="py-2 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rooms.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-stone-500">
                    No rooms in the database yet.
                  </td>
                </tr>
              ) : (
                rooms.map((room) => {
                  const active = room.is_published === true;
                  return (
                    <tr
                      key={room.id}
                      className="border-b border-stone-100 last:border-0"
                    >
                      <td className="py-3 pr-4 font-medium text-stone-900">
                        {listingTitle(room.title) || room.slug}
                      </td>
                      <td className="py-3 pr-4 text-stone-700">
                        {displaySuburbName(room.suburb) || "—"}
                      </td>
                      <td className="py-3 pr-4 tabular-nums text-stone-700">
                        {room.price_per_day_cents
                          ? formatAUDFromCents(room.price_per_day_cents)
                          : "—"}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            active
                              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                              : "border-amber-200 bg-amber-50 text-amber-800"
                          }`}
                        >
                          {active ? "Active" : "Draft"}
                        </span>
                      </td>
                      <td className="py-3">
                        <div className="flex flex-wrap items-center gap-3">
                          <Link
                            href={`/rooms/${room.slug}`}
                            className="cursor-pointer text-sm font-semibold text-[#0f4c45] underline-offset-2 hover:underline"
                          >
                            View
                          </Link>
                          <AdminPublishToggle
                            roomId={room.id}
                            isPublished={active}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </details>

      <section
        id="inquiries"
        className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
      >
        <h2 className="text-lg font-semibold text-stone-900">
          Recent Clinician Inquiries
        </h2>
        <p className="mt-1 text-sm text-stone-500">
          {filtered
            ? `Showing ${recentLeads.length} of ${allLeads.length} inquiries`
            : `${allLeads.length} listing inquiries, contact messages, and suburb alerts`}
        </p>
        <AdminInquiryFilters filters={filters} />
        <div className="mt-4 overflow-x-auto">
          <table className="w-full table-fixed text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 text-xs font-semibold uppercase tracking-wider text-stone-500">
                <th className="w-[7rem] py-2 pr-4 font-semibold">
                  <Link
                    href={adminLeadsHref(filters, { sort: nextDateSort })}
                    scroll={false}
                    className="cursor-pointer hover:text-stone-800"
                  >
                    Date
                    {filters.sort === "oldest"
                      ? " ↑"
                      : filters.sort === "newest"
                        ? " ↓"
                        : ""}
                  </Link>
                </th>
                <th className="w-[12rem] py-2 pr-4 font-semibold">
                  <Link
                    href={adminLeadsHref(filters, { sort: nextNameSort })}
                    scroll={false}
                    className="cursor-pointer hover:text-stone-800"
                  >
                    Clinician Name
                    {filters.sort === "name"
                      ? " ↑"
                      : filters.sort === "name-desc"
                        ? " ↓"
                        : ""}
                  </Link>
                </th>
                <th className="w-[10.5rem] py-2 pr-4 font-semibold">Category</th>
                <th className="py-2 pr-4 font-semibold">Target Suburb / Room</th>
                <th className="w-[16rem] py-2 font-semibold">
                  Contact Email / Phone
                </th>
              </tr>
            </thead>
            <tbody>
              {recentLeads.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-stone-500">
                    {filtered
                      ? "No inquiries match these filters."
                      : "No inquiries yet."}
                  </td>
                </tr>
              ) : (
                recentLeads.map((lead) => {
                  const href = leadHref(lead);
                  const category = leadCategory(lead);
                  const target = leadTargetLabel(lead, suburbBySlug);
                  return (
                    <tr
                      key={`${lead.kind}-${lead.id}`}
                      className="relative cursor-pointer border-b border-stone-100 last:border-0 hover:bg-stone-50"
                    >
                      <td className="whitespace-nowrap py-3 pr-4 text-stone-700">
                        <Link
                          href={href}
                          className="after:absolute after:inset-0"
                        >
                          {formatLeadDate(lead.created_at)}
                        </Link>
                      </td>
                      <td className="truncate whitespace-nowrap py-3 pr-4 font-medium text-stone-900">
                        {lead.sender_name || "—"}
                      </td>
                      <td className="whitespace-nowrap py-3 pr-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${category.className}`}
                        >
                          {category.label}
                        </span>
                      </td>
                      <td
                        className="max-w-0 truncate py-3 pr-4 text-stone-700"
                        title={target}
                      >
                        {target}
                      </td>
                      <td className="truncate py-3 text-stone-700">
                        <div className="min-w-0">
                          <p className="truncate">{lead.sender_email || "—"}</p>
                          {lead.sender_phone ? (
                            <p className="truncate text-stone-500">
                              {lead.sender_phone}
                            </p>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

function MetricCard({ label, value, hint }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
        {label}
      </p>
      <p className="mt-2 text-3xl font-semibold tabular-nums text-[#0f4c45]">
        {value}
      </p>
      <p className="mt-1 text-xs text-stone-500">{hint}</p>
    </div>
  );
}
