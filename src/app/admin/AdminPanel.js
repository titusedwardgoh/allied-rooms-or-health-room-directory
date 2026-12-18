import {
  applyLeadFilters,
  leadCategory,
} from "@/app/admin/lead-utils";
import {
  AdminIdsSync,
  AdminTabContent,
} from "@/components/admin/AdminDashboardShell";
import { displaySuburbName } from "@/lib/locations";
import { createSupabaseAdminClient } from "@/lib/supabase";
import {
  dailyCountSeries,
  monthlyCountSeriesFromAugust,
} from "@/lib/timeSeries";

export default async function AdminPanel({ filters }) {
  const admin = createSupabaseAdminClient();
  let rooms = [];
  let inquiryCount = 0;
  let alertTotalCount = 0;
  let inquiries = [];
  let alerts = [];
  let outreach = [];

  if (admin) {
    const [
      roomsRes,
      inquiryCountRes,
      inquiriesRes,
      alertCountRes,
      alertsRes,
      outreachRes,
    ] = await Promise.all([
      admin
        .from("rooms")
        .select(
          "id, title, slug, suburb, price_per_day_cents, is_published, created_at, host:profiles(practice_name)",
        )
        .order("created_at", { ascending: false }),
      admin.from("inquiries").select("*", { count: "exact", head: true }),
      admin
        .from("inquiries")
        .select(
          "id, created_at, sender_name, sender_email, sender_phone, topic, source, room_title, room_slug, email_sent, responded",
        )
        .order("created_at", { ascending: false })
        .limit(300),
      admin.from("room_alerts").select("*", { count: "exact", head: true }),
      admin
        .from("room_alerts")
        .select("id, created_at, email, suburb, days")
        .order("created_at", { ascending: false })
        .limit(300),
      admin
        .from("clinic_outreach")
        .select(
          "id, clinic_name, email, suburb, responded, email_sent, contacted_at, created_at",
        )
        .order("contacted_at", { ascending: false })
        .limit(500),
    ]);

    for (const result of [
      roomsRes,
      inquiryCountRes,
      inquiriesRes,
      alertCountRes,
      alertsRes,
      outreachRes,
    ]) {
      if (result.error) console.error("Admin fetch:", result.error.message);
    }

    rooms = roomsRes.data || [];
    inquiryCount = inquiryCountRes.count || 0;
    inquiries = inquiriesRes.data || [];
    if (
      inquiriesRes.error &&
      /email_sent|responded/.test(inquiriesRes.error.message)
    ) {
      const fallback = await admin
        .from("inquiries")
        .select(
          "id, created_at, sender_name, sender_email, sender_phone, topic, source, room_title, room_slug",
        )
        .order("created_at", { ascending: false })
        .limit(300);
      if (fallback.error) {
        console.error("Admin fetch:", fallback.error.message);
      }
      inquiries = (fallback.data || []).map((row) => ({
        ...row,
        email_sent: false,
        responded: false,
      }));
    }
    alertTotalCount = alertCountRes.count || 0;
    alerts = alertsRes.data || [];
    outreach = outreachRes.data || [];
  }

  const published = rooms.filter((room) => room.is_published);
  const activeRooms = published.length;
  const draftRooms = rooms.length - activeRooms;
  const activeSuburbs = new Set(
    published
      .map((room) => String(room.suburb || "").trim().toLowerCase())
      .filter(Boolean),
  ).size;
  const totalLeads = inquiryCount + alertTotalCount;
  const suburbBySlug = Object.fromEntries(
    rooms
      .filter((room) => room.slug)
      .map((room) => [room.slug, room.suburb]),
  );

  const suburbCounts = new Map();
  for (const room of published) {
    const name = displaySuburbName(room.suburb) || room.suburb;
    if (!name) continue;
    suburbCounts.set(name, (suburbCounts.get(name) || 0) + 1);
  }
  const topSuburbs = [...suburbCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 8)
    .map(([name, count]) => ({ name, count }));

  const roomDates = rooms.map((room) => room.created_at);
  const listingInquiryDates = inquiries
    .filter((row) => row.source === "listing")
    .map((row) => row.created_at);
  const roomSeries = {
    monthly: monthlyCountSeriesFromAugust(roomDates),
    daily: dailyCountSeries(roomDates),
  };
  const inquirySeries = {
    monthly: monthlyCountSeriesFromAugust(listingInquiryDates),
    daily: dailyCountSeries(listingInquiryDates),
  };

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
  const tabCategory =
    filters.tab === "contact"
      ? "contact"
      : filters.tab === "inquiries"
        ? "listing"
        : filters.tab === "alerts"
          ? "alert"
          : "all";
  const listingCount = allLeads.filter(
    (lead) => leadCategory(lead).key === "listing",
  ).length;
  const contactCount = allLeads.filter(
    (lead) => leadCategory(lead).key === "contact",
  ).length;
  const alertCount = allLeads.filter(
    (lead) => leadCategory(lead).key === "alert",
  ).length;
  const recentLeads = applyLeadFilters(
    allLeads,
    {
      ...filters,
      category: tabCategory === "all" ? filters.category : tabCategory,
    },
    suburbBySlug,
  );
  const overviewLeads = applyLeadFilters(
    allLeads,
    { category: "all", sort: "newest", q: "" },
    suburbBySlug,
  ).slice(0, 10);

  const idsByTab = {
    rooms: rooms.map((room) => room.id),
    inquiries: inquiries
      .filter((row) => row.source === "listing")
      .map((row) => row.id),
    contact: inquiries
      .filter((row) => row.source === "contact")
      .map((row) => row.id),
    alerts: alerts.map((row) => row.id),
    outreach: outreach.map((row) => row.id),
  };

  return (
    <>
      <AdminIdsSync idsByTab={idsByTab} />
      <AdminTabContent
        metrics={{
          activeRooms,
          draftRooms,
          activeSuburbs,
          totalLeads,
        }}
        rooms={rooms}
        recentLeads={recentLeads}
        overviewLeads={overviewLeads}
        topSuburbs={topSuburbs}
        roomSeries={roomSeries}
        inquirySeries={inquirySeries}
        suburbBySlug={suburbBySlug}
        filters={filters}
        filtered={
          recentLeads.length !==
          (tabCategory === "listing"
            ? listingCount
            : tabCategory === "contact"
              ? contactCount
              : tabCategory === "alert"
                ? alertCount
                : allLeads.length)
        }
        allLeadsCount={allLeads.length}
        listingCount={listingCount}
        contactCount={contactCount}
        alertCount={alertCount}
        outreach={outreach}
      />
    </>
  );
}
