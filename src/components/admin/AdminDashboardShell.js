"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Menu, X } from "lucide-react";
import {
  deleteInquiries,
  deleteRoomAlerts,
  setRoomsPublished,
  signOutAdmin,
} from "@/app/admin/actions";
import {
  adminLeadsHref,
  formatLeadDate,
  leadCategory,
  leadHref,
  leadTargetLabel,
} from "@/app/admin/lead-utils";
import AdminBulkBar, {
  viewedBulkActions,
} from "@/components/admin/AdminBulkBar";
import AdminCheckbox from "@/components/admin/AdminCheckbox";
import AdminInquiryFilters from "@/components/admin/AdminInquiryFilters";
import AdminNewBadge from "@/components/admin/AdminNewBadge";
import useAdminSelection from "@/components/admin/useAdminSelection";
import AdminOutreachView from "@/components/admin/AdminOutreachView";
import AdminPanelFallback from "@/components/admin/AdminPanelFallback";
import AdminPublishToggle from "@/components/admin/AdminPublishToggle";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminTimeChart from "@/components/admin/AdminTimeChart";
import {
  countUnseen,
  isItemUnseen,
  isLeadUnseen,
  leadSeenTab,
  useAdminSeen,
} from "@/components/admin/useAdminSeen";
import { FadeIn } from "@/components/FadeIn";
import { formatAUDFromCents, listingTitle } from "@/lib/format";
import { displaySuburbName } from "@/lib/locations";

const AdminIdsContext = createContext(null);

export function AdminIdsSync({ idsByTab }) {
  const setIds = useContext(AdminIdsContext);
  useEffect(() => {
    if (setIds && idsByTab) setIds(idsByTab);
  }, [idsByTab, setIds]);
  return null;
}

const TAB_COPY = {
  overview: {
    title: "Overview",
    subtitle: "Platform snapshot, latest clinician leads, and listing coverage.",
  },
  inquiries: {
    title: "Clinician inquiries",
    subtitle: "Messages sent from a room listing.",
  },
  contact: {
    title: "Contact page",
    subtitle: "Messages sent from the contact form.",
  },
  alerts: {
    title: "Suburb inquiries",
    subtitle: "Sign-ups to be notified when a room is listed in a suburb.",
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
  filters,
  children,
}) {
  return (
    <AdminDashboardChrome userEmail={userEmail} filters={filters}>
      {children}
    </AdminDashboardChrome>
  );
}

function AdminDashboardChrome({ userEmail, filters, children }) {
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pendingTab, setPendingTab] = useState(null);
  const [idsByTab, setIdsByTab] = useState({});
  const serverTab = filters.tab || "overview";
  const tab = pendingTab || serverTab;
  const showLoading = Boolean(pendingTab && pendingTab !== serverTab);
  const copy = TAB_COPY[tab] || TAB_COPY.overview;
  const { seen, ready } = useAdminSeen();
  const unseenCounts = useMemo(() => {
    if (!ready) return {};
    return {
      rooms: countUnseen(idsByTab.rooms, seen.rooms),
      inquiries: countUnseen(idsByTab.inquiries, seen.inquiries),
      contact: countUnseen(idsByTab.contact, seen.contact),
      alerts: countUnseen(idsByTab.alerts, seen.alerts),
      outreach: countUnseen(idsByTab.outreach, seen.outreach),
    };
  }, [idsByTab, ready, seen]);

  useEffect(() => {
    if (pendingTab && serverTab === pendingTab) setPendingTab(null);
  }, [serverTab, pendingTab]);

  useEffect(() => {
    setDrawerOpen(false);
  }, [tab]);

  function handleNavigate(id) {
    setDrawerOpen(false);
    if (id && id !== serverTab) setPendingTab(id);
  }

  useEffect(() => {
    function refreshIfVisible() {
      if (document.visibilityState === "visible") router.refresh();
    }
    document.addEventListener("visibilitychange", refreshIfVisible);
    window.addEventListener("focus", refreshIfVisible);
    return () => {
      document.removeEventListener("visibilitychange", refreshIfVisible);
      window.removeEventListener("focus", refreshIfVisible);
    };
  }, [router]);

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
    <AdminIdsContext.Provider value={setIdsByTab}>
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
          inquiryCount={unseenCounts.inquiries}
          contactCount={unseenCounts.contact}
          alertCount={unseenCounts.alerts}
          roomCount={unseenCounts.rooms}
          outreachCount={unseenCounts.outreach}
          onNavigate={handleNavigate}
        />
      </aside>

      <aside className="hidden w-64 shrink-0 border-r border-stone-200 bg-white lg:block">
        <div className="sticky top-16 flex h-[calc(100vh-4rem)] flex-col p-4 sm:top-[4.8rem] sm:h-[calc(100vh-4.8rem)]">
          <AdminSidebar
            tab={tab}
            filters={filters}
            userEmail={userEmail}
            inquiryCount={unseenCounts.inquiries}
            contactCount={unseenCounts.contact}
            alertCount={unseenCounts.alerts}
            roomCount={unseenCounts.rooms}
            outreachCount={unseenCounts.outreach}
            onNavigate={handleNavigate}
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
          {showLoading ? <AdminPanelFallback /> : null}
          <div hidden={showLoading}>{children}</div>
        </div>
      </div>
    </div>
    </AdminIdsContext.Provider>
  );
}

export function AdminTabContent({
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
  listingCount = 0,
  contactCount = 0,
  alertCount = 0,
  outreach = [],
}) {
  const tab = filters.tab || "overview";
  const { seen, ready, markSeen, markSeenMany, markUnseenMany } =
    useAdminSeen();
  const displaySeen = ready ? seen : null;

  return (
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
          seen={displaySeen}
          markSeen={markSeen}
        />
      ) : null}
      {tab === "inquiries" ? (
        <InquiriesView
          recentLeads={recentLeads}
          suburbBySlug={suburbBySlug}
          filters={filters}
          filtered={filtered}
          totalCount={listingCount}
          nameLabel="Clinician"
          emptyLabel="No clinician inquiries yet."
          seen={displaySeen}
          markSeen={markSeen}
          markSeenMany={markSeenMany}
          markUnseenMany={markUnseenMany}
        />
      ) : null}
      {tab === "contact" ? (
        <InquiriesView
          recentLeads={recentLeads}
          suburbBySlug={suburbBySlug}
          filters={filters}
          filtered={filtered}
          totalCount={contactCount}
          nameLabel="Name"
          emptyLabel="No contact page inquiries yet."
          seen={displaySeen}
          markSeen={markSeen}
          markSeenMany={markSeenMany}
          markUnseenMany={markUnseenMany}
        />
      ) : null}
      {tab === "alerts" ? (
        <InquiriesView
          recentLeads={recentLeads}
          suburbBySlug={suburbBySlug}
          filters={filters}
          filtered={filtered}
          totalCount={alertCount}
          nameLabel="Email"
          emptyLabel="No suburb inquiries yet."
          seen={displaySeen}
          markSeen={markSeen}
          markSeenMany={markSeenMany}
          markUnseenMany={markUnseenMany}
        />
      ) : null}
      {tab === "rooms" ? (
        <RoomsView
          rooms={rooms}
          seen={displaySeen}
          markSeen={markSeen}
          markSeenMany={markSeenMany}
          markUnseenMany={markUnseenMany}
        />
      ) : null}
      {tab === "outreach" ? (
        <AdminOutreachView
          clinics={outreach}
          seen={displaySeen}
          markSeen={markSeen}
          markSeenMany={markSeenMany}
          markUnseenMany={markUnseenMany}
        />
      ) : null}
    </FadeIn>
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
  seen = {},
  markSeen,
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
          isRowNew={(lead) => isLeadUnseen(lead, seen)}
          onOpen={(lead) => markSeen?.(leadSeenTab(lead), lead.id)}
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
  totalCount,
  nameLabel,
  emptyLabel,
  seen,
  markSeen,
  markSeenMany,
  markUnseenMany,
}) {
  const router = useRouter();
  const selection = useAdminSelection(recentLeads.map((lead) => lead.id));
  const count = selection.selectedIds.length;
  const label =
    filters.tab === "contact"
      ? count === 1
        ? "contact message"
        : "contact messages"
      : filters.tab === "alerts"
        ? count === 1
          ? "suburb inquiry"
          : "suburb inquiries"
        : count === 1
          ? "inquiry"
          : "inquiries";

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-stone-900">
        {filters.tab === "contact"
          ? "Contact page"
          : filters.tab === "alerts"
            ? "Suburb inquiries"
            : "Clinician inquiries"}
      </h2>
      <p className="mt-1 text-sm text-stone-500">
        {filtered
          ? `Showing ${recentLeads.length} of ${totalCount}`
          : `${totalCount} ${
              filters.tab === "contact"
                ? "contact form messages"
                : filters.tab === "alerts"
                  ? "suburb alert sign-ups"
                  : "listing inquiries"
            }`}
      </p>
      <div className="mt-4">
        <AdminInquiryFilters filters={filters} />
      </div>
      <AdminBulkBar
        count={count}
        onDone={() => {
          selection.clear();
          router.refresh();
        }}
        actions={[
          ...viewedBulkActions(
            filters.tab === "alerts"
              ? "alerts"
              : filters.tab === "contact"
                ? "contact"
                : "inquiries",
            selection.selectedIds,
            markSeenMany,
            markUnseenMany,
          ),
          {
            id: "delete",
            label: "Delete",
            tone: "danger",
            pendingLabel: "Deleting…",
            confirmTitle: `Delete ${count} ${label}?`,
            confirmBody: "This cannot be undone.",
            confirmLabel: "Delete",
            onConfirm: () =>
              filters.tab === "alerts"
                ? deleteRoomAlerts(selection.selectedIds)
                : deleteInquiries(selection.selectedIds),
          },
        ]}
      />
      <InquiriesTable
        leads={recentLeads}
        suburbBySlug={suburbBySlug}
        filters={filters}
        nameLabel={nameLabel}
        hideCategory
        emptyLabel={
          filtered ? "No inquiries match these filters." : emptyLabel
        }
        isRowNew={(lead) => isLeadUnseen(lead, seen)}
        onOpen={(lead) => markSeen?.(leadSeenTab(lead), lead.id)}
        selection={selection}
      />
    </section>
  );
}

function formatAddedMonthYear(iso) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const month = date.toLocaleDateString("en-AU", { month: "short" });
  const year = String(date.getFullYear()).slice(-2);
  return `${month} ${year}`;
}

const ROOM_STATUS_FILTERS = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "draft", label: "Draft" },
];

const ROOM_SORTS = [
  { id: "newest", label: "Newest first" },
  { id: "oldest", label: "Oldest first" },
  { id: "title", label: "Title A–Z" },
  { id: "title-desc", label: "Title Z–A" },
  { id: "suburb", label: "Suburb A–Z" },
  { id: "clinic", label: "Clinic A–Z" },
  { id: "clinic-desc", label: "Clinic Z–A" },
  { id: "rate-desc", label: "Rate high–low" },
  { id: "rate", label: "Rate low–high" },
];

const ROOM_SEARCH_CLASS =
  "w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2 text-sm font-medium text-stone-900 placeholder-stone-400 outline-none transition focus:border-teal-800 focus:bg-white focus:ring-2 focus:ring-teal-900/10 sm:w-64";

const ROOM_SELECT_CLASS =
  "cursor-pointer rounded-xl border border-stone-200 bg-stone-50/50 px-3 py-2 text-sm font-medium text-stone-800 outline-none transition focus:border-teal-800 focus:bg-white focus:ring-2 focus:ring-teal-900/10";

function roomStamp(room) {
  return new Date(room.created_at).getTime() || 0;
}

function roomTitleKey(room) {
  return String(listingTitle(room.title) || room.slug || "").toLowerCase();
}

function roomClinicName(room) {
  const host = Array.isArray(room?.host) ? room.host[0] : room?.host;
  return String(host?.practice_name || "").trim();
}

function RoomsView({ rooms, seen, markSeen, markSeenMany, markUnseenMany }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sort, setSort] = useState("newest");

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    let next = rooms;

    if (statusFilter === "active") {
      next = next.filter((room) => room.is_published === true);
    } else if (statusFilter === "draft") {
      next = next.filter((room) => room.is_published !== true);
    }

    if (needle) {
      next = next.filter((room) => {
        const hay = [
          listingTitle(room.title),
          roomClinicName(room),
          room.slug,
          room.suburb,
          displaySuburbName(room.suburb),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return hay.includes(needle);
      });
    }

    const sorted = [...next];
    sorted.sort((a, b) => {
      if (sort === "oldest") return roomStamp(a) - roomStamp(b);
      if (sort === "title" || sort === "title-desc") {
        const cmp = roomTitleKey(a).localeCompare(roomTitleKey(b), "en-AU");
        return sort === "title-desc" ? -cmp : cmp;
      }
      if (sort === "clinic" || sort === "clinic-desc") {
        const cmp = roomClinicName(a).localeCompare(roomClinicName(b), "en-AU");
        return sort === "clinic-desc" ? -cmp : cmp;
      }
      if (sort === "suburb") {
        return String(displaySuburbName(a.suburb) || a.suburb || "").localeCompare(
          String(displaySuburbName(b.suburb) || b.suburb || ""),
          "en-AU",
        );
      }
      if (sort === "rate" || sort === "rate-desc") {
        const ar = a.price_per_day_cents || 0;
        const br = b.price_per_day_cents || 0;
        return sort === "rate-desc" ? br - ar : ar - br;
      }
      return roomStamp(b) - roomStamp(a);
    });
    return sorted;
  }, [rooms, query, statusFilter, sort]);

  const selection = useAdminSelection(rows.map((room) => room.id));
  const selectedRooms = rows.filter((room) => selection.isSelected(room.id));
  const selectedCount = selection.selectedIds.length;
  const canPublish = selectedRooms.some((room) => room.is_published !== true);
  const canUnpublish = selectedRooms.some((room) => room.is_published === true);
  const filtered = rows.length !== rooms.length;
  const nextDateSort = sort === "oldest" ? "newest" : "oldest";
  const nextTitleSort = sort === "title" ? "title-desc" : "title";
  const nextClinicSort = sort === "clinic" ? "clinic-desc" : "clinic";
  const nextSuburbSort = sort === "suburb" ? "newest" : "suburb";
  const nextRateSort = sort === "rate-desc" ? "rate" : "rate-desc";

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-stone-900">Room inventory</h2>
      <p className="mt-1 text-sm text-stone-500">
        {filtered
          ? `Showing ${rows.length} of ${rooms.length} listings`
          : `${rooms.length} listing${rooms.length === 1 ? "" : "s"} in the directory.`}
      </p>
      <div className="mt-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {ROOM_STATUS_FILTERS.map((item) => {
            const active = statusFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setStatusFilter(item.id)}
                className={`inline-flex cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "border-teal-900 bg-teal-900 text-white"
                    : "border-stone-200 bg-stone-50 text-stone-700 hover:border-stone-300 hover:bg-white"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search title, clinic, suburb…"
            className={ROOM_SEARCH_CLASS}
            aria-label="Search rooms"
          />
          <label className="flex items-center gap-2 text-sm text-stone-600">
            <span className="shrink-0">Sort</span>
            <select
              className={ROOM_SELECT_CLASS}
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              {ROOM_SORTS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <AdminBulkBar
        count={selectedCount}
        onDone={() => {
          selection.clear();
          router.refresh();
        }}
        actions={[
          ...viewedBulkActions(
            "rooms",
            selection.selectedIds,
            markSeenMany,
            markUnseenMany,
          ),
          {
            id: "publish",
            label: "Publish",
            pendingLabel: "Publishing…",
            disabled: !canPublish,
            onConfirm: () =>
              setRoomsPublished(
                selectedRooms
                  .filter((room) => room.is_published !== true)
                  .map((room) => room.id),
                true,
              ),
          },
          {
            id: "unpublish",
            label: "Unpublish",
            tone: "danger",
            pendingLabel: "Unpublishing…",
            disabled: !canUnpublish,
            confirmTitle: `Unpublish ${selectedRooms.filter((room) => room.is_published).length} listing${
              selectedRooms.filter((room) => room.is_published).length === 1
                ? ""
                : "s"
            }?`,
            confirmBody:
              "They will be removed from the public directory. Practitioners will no longer be able to find or inquire about them.",
            confirmLabel: "Unpublish",
            onConfirm: () =>
              setRoomsPublished(
                selectedRooms
                  .filter((room) => room.is_published === true)
                  .map((room) => room.id),
                false,
              ),
          },
        ]}
      />
      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead>
            <tr className="border-b border-stone-200 text-xs font-semibold uppercase tracking-wider text-stone-500">
              <th className="w-10 py-2 pr-3 font-semibold">
                <AdminCheckbox
                  checked={selection.allSelected}
                  indeterminate={selection.someSelected}
                  onChange={selection.toggleAll}
                  label="Select all rooms"
                />
              </th>
              <th className="py-2 pr-4 font-semibold">
                <button
                  type="button"
                  onClick={() => setSort(nextTitleSort)}
                  className="cursor-pointer hover:text-stone-800"
                >
                  Room Title
                  {sort === "title" ? " ↑" : sort === "title-desc" ? " ↓" : ""}
                </button>
              </th>
              <th className="py-2 pr-4 font-semibold">
                <button
                  type="button"
                  onClick={() => setSort(nextClinicSort)}
                  className="cursor-pointer hover:text-stone-800"
                >
                  Clinic
                  {sort === "clinic" ? " ↑" : sort === "clinic-desc" ? " ↓" : ""}
                </button>
              </th>
              <th className="py-2 pr-4 font-semibold">
                <button
                  type="button"
                  onClick={() => setSort(nextDateSort)}
                  className="cursor-pointer hover:text-stone-800"
                >
                  Date added
                  {sort === "oldest" ? " ↑" : sort === "newest" ? " ↓" : ""}
                </button>
              </th>
              <th className="py-2 pr-4 font-semibold">
                <button
                  type="button"
                  onClick={() => setSort(nextSuburbSort)}
                  className="cursor-pointer hover:text-stone-800"
                >
                  Suburb
                  {sort === "suburb" ? " ↑" : ""}
                </button>
              </th>
              <th className="py-2 pr-4 font-semibold">
                <button
                  type="button"
                  onClick={() => setSort(nextRateSort)}
                  className="cursor-pointer hover:text-stone-800"
                >
                  Day Rate
                  {sort === "rate" ? " ↑" : sort === "rate-desc" ? " ↓" : ""}
                </button>
              </th>
              <th className="py-2 pr-4 font-semibold">Status</th>
              <th className="py-2 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-stone-500">
                  {rooms.length === 0
                    ? "No rooms in the database yet."
                    : "No rooms match these filters."}
                </td>
              </tr>
            ) : (
              rows.map((room) => {
                const active = room.is_published === true;
                const href = room.slug ? `/rooms/${room.slug}` : null;
                return (
                  <tr
                    key={room.id}
                    className={`border-b border-stone-100 last:border-0 ${
                      href
                        ? "relative cursor-pointer hover:bg-stone-50"
                        : ""
                    }`}
                  >
                    <td className="relative z-10 py-3 pr-3">
                      <AdminCheckbox
                        checked={selection.isSelected(room.id)}
                        onChange={() => selection.toggle(room.id)}
                        label={`Select ${listingTitle(room.title) || room.slug}`}
                      />
                    </td>
                    <td className="py-3 pr-4 font-medium text-stone-900">
                      {href ? (
                        <Link
                          href={href}
                          onClick={() => markSeen?.("rooms", room.id)}
                          className="inline-flex items-center gap-2 after:absolute after:inset-0"
                        >
                          {listingTitle(room.title) || room.slug}
                          {isItemUnseen(seen, "rooms", room.id) ? (
                            <AdminNewBadge />
                          ) : null}
                        </Link>
                      ) : (
                        <span className="inline-flex items-center gap-2">
                          {listingTitle(room.title) || room.slug}
                          {isItemUnseen(seen, "rooms", room.id) ? (
                            <AdminNewBadge />
                          ) : null}
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-stone-700">
                      {roomClinicName(room) || "—"}
                    </td>
                    <td className="whitespace-nowrap py-3 pr-4 text-stone-700">
                      {formatAddedMonthYear(room.created_at)}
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
                    <td className="relative z-10 py-3">
                      <AdminPublishToggle
                        roomId={room.id}
                        isPublished={active}
                        roomTitle={listingTitle(room.title) || room.slug}
                      />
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
  hideCategory = false,
  nameLabel = "Clinician Name",
  emptyLabel = "No inquiries yet.",
  isRowNew,
  onOpen,
  selection,
}) {
  const nextDateSort = filters.sort === "oldest" ? "newest" : "oldest";
  const nextNameSort = filters.sort === "name" ? "name-desc" : "name";
  const sortTab = filters.tab || "inquiries";
  const showSelect = Boolean(selection) && !compact;
  const emptyCols =
    (compact ? (hideCategory ? 3 : 4) : hideCategory ? 4 : 5) +
    (showSelect ? 1 : 0);

  return (
    <div className={`${compact ? "mt-4" : "mt-4"} overflow-x-auto`}>
      <table
        className={`w-full text-left text-sm ${compact ? "" : "table-fixed"}`}
      >
        <thead>
          <tr className="border-b border-stone-200 text-xs font-semibold uppercase tracking-wider text-stone-500">
            {showSelect ? (
              <th className="w-10 py-2 pr-3 font-semibold">
                <AdminCheckbox
                  checked={selection.allSelected}
                  indeterminate={selection.someSelected}
                  onChange={selection.toggleAll}
                  label="Select all"
                />
              </th>
            ) : null}
            <th className={`${compact ? "" : "w-[7rem]"} py-2 pr-4 font-semibold`}>
              {compact ? (
                "Date"
              ) : (
                <Link
                  href={adminLeadsHref(filters, {
                    sort: nextDateSort,
                    tab: sortTab,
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
                nameLabel
              ) : (
                <Link
                  href={adminLeadsHref(filters, {
                    sort: nextNameSort,
                    tab: sortTab,
                  })}
                  scroll={false}
                  className="cursor-pointer hover:text-stone-800"
                >
                  {nameLabel}
                  {filters.sort === "name"
                    ? " ↑"
                    : filters.sort === "name-desc"
                      ? " ↓"
                      : ""}
                </Link>
              )}
            </th>
            {hideCategory ? null : (
              <th
                className={`${compact ? "" : "w-[10.5rem]"} py-2 pr-4 font-semibold`}
              >
                Category
              </th>
            )}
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
                colSpan={emptyCols}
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
              const unseen = isRowNew?.(lead);
              return (
                <tr
                  key={`${lead.kind}-${lead.id}`}
                  className="relative cursor-pointer border-b border-stone-100 last:border-0 hover:bg-stone-50"
                >
                  {showSelect ? (
                    <td className="relative z-10 py-3 pr-3">
                      <AdminCheckbox
                        checked={selection.isSelected(lead.id)}
                        onChange={() => selection.toggle(lead.id)}
                        label={`Select ${
                          nameLabel === "Email"
                            ? lead.sender_email || "inquiry"
                            : lead.sender_name || "inquiry"
                        }`}
                      />
                    </td>
                  ) : null}
                  <td className="whitespace-nowrap py-3 pr-4 text-stone-700">
                    <Link
                      href={href}
                      onClick={() => onOpen?.(lead)}
                      className="after:absolute after:inset-0"
                    >
                      {formatLeadDate(lead.created_at)}
                    </Link>
                  </td>
                  <td className="truncate whitespace-nowrap py-3 pr-4 font-medium text-stone-900">
                    <span className="inline-flex max-w-full items-center gap-2">
                      <span className="truncate">
                        {nameLabel === "Email"
                          ? lead.sender_email || "—"
                          : lead.sender_name || "—"}
                      </span>
                      {unseen ? <AdminNewBadge /> : null}
                    </span>
                  </td>
                  {hideCategory ? null : (
                    <td className="whitespace-nowrap py-3 pr-4">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${category.className}`}
                      >
                        {category.label}
                      </span>
                    </td>
                  )}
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
