"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { signOutAdmin } from "@/app/admin/actions";
import {
  adminLeadsHref,
  formatLeadDate,
  leadCategory,
  leadHref,
  leadTargetLabel,
} from "@/app/admin/lead-utils";
import AdminInquiryFilters from "@/components/admin/AdminInquiryFilters";
import AdminOutreachView from "@/components/admin/AdminOutreachView";
import AdminPublishToggle from "@/components/admin/AdminPublishToggle";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminTimeChart from "@/components/admin/AdminTimeChart";
import { FadeIn } from "@/components/FadeIn";
import { formatAUDFromCents, listingTitle } from "@/lib/format";
import { displaySuburbName } from "@/lib/locations";

const TAB_COPY = {
  overview: {
    title: "Overview",
    subtitle: "Platform snapshot, latest clinician leads, and listing coverage.",
  },
  inquiries: {
    title: "Inquiries",
    subtitle: "Listing inquiries, contact messages, and suburb alerts.",
  },
  rooms: {
    title: "Rooms",
    subtitle: "Directory inventory, publish status, and day rates.",
  },
  outreach: {
    title: "Outreach",
    subtitle: "Clinics contacted about listing sessional rooms.",
  },
};

export default function AdminDashboardShell({
  userEmail,
  metrics,
  rooms,
  recentLeads,
  overviewLeads,
  topSuburbs,
  roomSeries,
  inquirySeries,
  suburbBySlug,
  filters,
  filtered,
  allLeadsCount,
  outreach = [],
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const tab = filters.tab || "overview";
  const copy = TAB_COPY[tab] || TAB_COPY.overview;

  useEffect(() => {
    setDrawerOpen(false);
  }, [tab]);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    function onKeyDown(event) {
      if (event.key === "Escape") setDrawerOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  return (
    <div className="flex min-h-[calc(100vh-4rem)] sm:min-h-[calc(100vh-4.8rem)]">
      {drawerOpen ? (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-0 z-[70] bg-stone-900/25 lg:hidden"
          onClick={() => setDrawerOpen(false)}
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-[80] flex w-64 flex-col border-r border-stone-200 bg-white p-4 shadow-lg transition-transform duration-200 lg:hidden ${
          drawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-4 flex items-center justify-between px-1">
          <p className="text-sm font-semibold text-stone-900">
            AlliedRooms <span className="text-teal-900">Admin</span>
          </p>
          <button
            type="button"
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-50 hover:text-stone-800"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation"
          >
            <X className="size-5" />
          </button>
        </div>
        <AdminSidebar
          tab={tab}
          filters={filters}
          userEmail={userEmail}
          inquiryCount={allLeadsCount}
          roomCount={rooms.length}
          outreachCount={outreach.length}
          onNavigate={() => setDrawerOpen(false)}
        />
      </aside>

      <aside className="hidden w-64 shrink-0 border-r border-stone-200 bg-white lg:block">
        <div className="sticky top-16 flex h-[calc(100vh-4rem)] flex-col p-4 sm:top-[4.8rem] sm:h-[calc(100vh-4.8rem)]">
          <AdminSidebar
            tab={tab}
            filters={filters}
            userEmail={userEmail}
            inquiryCount={allLeadsCount}
            roomCount={rooms.length}
            outreachCount={outreach.length}
          />
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-3 border-b border-stone-200/80 px-4 py-4 sm:px-6 lg:border-0 lg:px-8 lg:pt-8 lg:pb-0">
          <button
            type="button"
            className="mt-0.5 rounded-lg p-1.5 text-stone-600 hover:bg-white hover:text-stone-900 lg:hidden"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation"
          >
            <Menu className="size-5" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl">
              {copy.title === "Overview" ? (
                <>
                  AlliedRooms <span className="text-teal-900">Admin</span>
                </>
              ) : (
                copy.title
              )}
            </h1>
            <p className="mt-1 text-sm text-stone-600">{copy.subtitle}</p>
          </div>
          <form action={signOutAdmin} className="shrink-0 lg:hidden">
            <button
              type="submit"
              className="rounded-full border border-stone-200 bg-white px-3 py-1.5 text-sm font-semibold text-stone-700"
            >
              Sign out
            </button>
          </form>
        </div>

        <div className="px-4 py-6 sm:px-6 lg:px-8">
          <FadeIn key={tab} y={16} duration={0.45} className="min-w-0">
            {tab === "overview" ? (
              <OverviewView
                metrics={metrics}
                overviewLeads={overviewLeads}
                topSuburbs={topSuburbs}
                roomSeries={roomSeries}
                inquirySeries={inquirySeries}
                suburbBySlug={suburbBySlug}
                filters={filters}
                allLeadsCount={allLeadsCount}
              />
            ) : null}
            {tab === "inquiries" ? (
              <InquiriesView
                recentLeads={recentLeads}
                suburbBySlug={suburbBySlug}
                filters={filters}
                filtered={filtered}
                allLeadsCount={allLeadsCount}
              />
            ) : null}
            {tab === "rooms" ? <RoomsView rooms={rooms} /> : null}
            {tab === "outreach" ? (
              <AdminOutreachView clinics={outreach} />
            ) : null}
          </FadeIn>
        </div>
      </div>
    </div>
  );
}

function OverviewView({
  metrics,
  overviewLeads,
  topSuburbs,
  roomSeries,
  inquirySeries,
  suburbBySlug,
  filters,
  allLeadsCount,
}) {
  const [chartRange, setChartRange] = useState("monthly");
  const daily = chartRange === "daily";
  const suburbMax = Math.max(1, ...topSuburbs.map((item) => item.count));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          label="Active Rooms"
          value={metrics.activeRooms}
          hint="Published sessional listings"
        />
        <MetricCard
          label="Total Inquiries"
          value={metrics.totalLeads}
          hint="Listing inquiries, contact forms, and suburb alerts"
        />
        <MetricCard
          label="Active Suburbs"
          value={metrics.activeSuburbs}
          hint="Distinct suburbs with live rooms"
        />
      </div>

      <div>
        <div className="mb-3 flex justify-end">
          <div className="inline-flex rounded-full border border-stone-200 bg-white p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setChartRange("monthly")}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                daily
                  ? "text-stone-600 hover:text-stone-900"
                  : "bg-[#0f4c45] text-white"
              }`}
            >
              Since August
            </button>
            <button
              type="button"
              onClick={() => setChartRange("daily")}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                daily
                  ? "bg-[#0f4c45] text-white"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              Last 30 days
            </button>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <AdminTimeChart
            key={`rooms-${chartRange}`}
            title="Rooms added"
            subtitle={
              daily
                ? "Listings created per day"
                : "Listings created per month"
            }
            series={daily ? roomSeries.daily : roomSeries.monthly}
          />
          <AdminTimeChart
            key={`inquiries-${chartRange}`}
            title="Clinician inquiries"
            subtitle={
              daily
                ? "Listing inquiries per day"
                : "Listing inquiries per month"
            }
            series={daily ? inquirySeries.daily : inquirySeries.monthly}
          />
        </div>
      </div>

      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-stone-900">Top suburbs</h2>
        <p className="mt-1 text-sm text-stone-500">
          Published listings by suburb
        </p>
        {topSuburbs.length === 0 ? (
          <p className="mt-4 text-sm text-stone-500">No published rooms yet.</p>
        ) : (
          <ul className="mt-5 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
            {topSuburbs.map((item) => (
              <li key={item.name}>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-medium text-stone-800">{item.name}</span>
                  <span className="tabular-nums text-stone-500">
                    {item.count}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-stone-100">
                  <div
                    className="h-full rounded-full bg-[#0f4c45]"
                    style={{ width: `${(item.count / suburbMax) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-stone-900">
              Recent inquiries
            </h2>
            <p className="mt-1 text-sm text-stone-500">
              Latest {overviewLeads.length} of {allLeadsCount}
            </p>
          </div>
          <Link
            href={adminLeadsHref(filters, { tab: "inquiries" })}
            className="text-sm font-semibold text-[#0f4c45] underline-offset-2 hover:underline"
          >
            View all
          </Link>
        </div>
        <InquiriesTable
          leads={overviewLeads}
          suburbBySlug={suburbBySlug}
          filters={filters}
          compact
        />
      </section>
    </div>
  );
}

function InquiriesView({
  recentLeads,
  suburbBySlug,
  filters,
  filtered,
  allLeadsCount,
}) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-stone-900">
        Clinician inquiries
      </h2>
      <p className="mt-1 text-sm text-stone-500">
        {filtered
          ? `Showing ${recentLeads.length} of ${allLeadsCount} inquiries`
          : `${allLeadsCount} listing inquiries, contact messages, and suburb alerts`}
      </p>
      <div className="mt-4">
        <AdminInquiryFilters filters={filters} />
      </div>
      <InquiriesTable
        leads={recentLeads}
        suburbBySlug={suburbBySlug}
        filters={filters}
        emptyLabel={
          filtered ? "No inquiries match these filters." : "No inquiries yet."
        }
      />
    </section>
  );
}

function RoomsView({ rooms }) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-stone-900">Room inventory</h2>
      <p className="mt-1 text-sm text-stone-500">
        {rooms.length} listing{rooms.length === 1 ? "" : "s"} in the directory.
      </p>
      <div className="mt-4 overflow-x-auto">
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
    </section>
  );
}

function InquiriesTable({
  leads,
  suburbBySlug,
  filters,
  compact = false,
  emptyLabel = "No inquiries yet.",
}) {
  const nextDateSort = filters.sort === "oldest" ? "newest" : "oldest";
  const nextNameSort = filters.sort === "name" ? "name-desc" : "name";

  return (
    <div className={`${compact ? "mt-4" : "mt-4"} overflow-x-auto`}>
      <table
        className={`w-full text-left text-sm ${compact ? "" : "table-fixed"}`}
      >
        <thead>
          <tr className="border-b border-stone-200 text-xs font-semibold uppercase tracking-wider text-stone-500">
            <th className={`${compact ? "" : "w-[7rem]"} py-2 pr-4 font-semibold`}>
              {compact ? (
                "Date"
              ) : (
                <Link
                  href={adminLeadsHref(filters, {
                    sort: nextDateSort,
                    tab: "inquiries",
                  })}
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
              )}
            </th>
            <th
              className={`${compact ? "" : "w-[12rem]"} py-2 pr-4 font-semibold`}
            >
              {compact ? (
                "Clinician"
              ) : (
                <Link
                  href={adminLeadsHref(filters, {
                    sort: nextNameSort,
                    tab: "inquiries",
                  })}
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
              )}
            </th>
            <th
              className={`${compact ? "" : "w-[10.5rem]"} py-2 pr-4 font-semibold`}
            >
              Category
            </th>
            <th className="py-2 pr-4 font-semibold">Target Suburb / Room</th>
            {compact ? null : (
              <th className="w-[16rem] py-2 font-semibold">
                Contact Email / Phone
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {leads.length === 0 ? (
            <tr>
              <td
                colSpan={compact ? 4 : 5}
                className="py-8 text-center text-stone-500"
              >
                {emptyLabel}
              </td>
            </tr>
          ) : (
            leads.map((lead) => {
              const href = leadHref(lead);
              const category = leadCategory(lead);
              const target = leadTargetLabel(lead, suburbBySlug);
              return (
                <tr
                  key={`${lead.kind}-${lead.id}`}
                  className="relative cursor-pointer border-b border-stone-100 last:border-0 hover:bg-stone-50"
                >
                  <td className="whitespace-nowrap py-3 pr-4 text-stone-700">
                    <Link href={href} className="after:absolute after:inset-0">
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
                    className={`${compact ? "" : "max-w-0"} truncate py-3 pr-4 text-stone-700`}
                    title={target}
                  >
                    {target}
                  </td>
                  {compact ? null : (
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
                  )}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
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
