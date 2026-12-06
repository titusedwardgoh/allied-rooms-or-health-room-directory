import { DAY_LABEL, listingTitle } from "@/lib/format";
import { displaySuburbName } from "@/lib/locations";

export function formatLeadDate(iso, withTime = false) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (withTime) {
    return date.toLocaleString("en-AU", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }
  return date.toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatLeadDays(days) {
  if (!Array.isArray(days) || days.length === 0) return "";
  return days.map((day) => DAY_LABEL[day] || day).join(", ");
}

export function leadCategory(lead) {
  if (lead.kind === "alert") {
    return {
      key: "alert",
      label: "Suburb alert",
      description:
        "Someone signed up to be notified when a sessional room is listed in a suburb.",
      className: "border-amber-200 bg-amber-50 text-amber-900",
    };
  }
  if (lead.source === "listing") {
    return {
      key: "listing",
      label: "Clinician inquiry",
      description:
        "A clinician inquired about a host clinic listing on AlliedRooms.",
      className: "border-teal-200 bg-teal-50 text-teal-900",
    };
  }
  return {
    key: "contact",
    label: "Contact page",
    description:
      "A general message sent to AlliedRooms from the contact page.",
    className: "border-sky-200 bg-sky-50 text-sky-900",
  };
}

function suburbFromSlug(suburbBySlug, slug) {
  if (!suburbBySlug || !slug) return "";
  if (typeof suburbBySlug.get === "function") {
    return suburbBySlug.get(slug) || "";
  }
  return suburbBySlug[slug] || "";
}

export function leadTargetLabel(lead, suburbBySlug) {
  if (lead.kind === "alert") {
    const name = displaySuburbName(lead.suburb);
    const days = formatLeadDays(lead.days);
    return days ? `${name} · ${days}` : name || "—";
  }
  const room = listingTitle(lead.room_title) || lead.room_slug;
  const suburbName = displaySuburbName(
    suburbFromSlug(suburbBySlug, lead.room_slug),
  );
  if (room && suburbName) return `${room} · ${suburbName}`;
  return room || suburbName || "—";
}

export function leadHref(lead) {
  return lead.kind === "alert"
    ? `/admin/alerts/${lead.id}`
    : `/admin/inquiries/${lead.id}`;
}

export const LEAD_CATEGORY_FILTERS = [
  { id: "all", label: "All" },
  { id: "listing", label: "Clinician inquiry" },
  { id: "contact", label: "Contact page" },
  { id: "alert", label: "Suburb alert" },
];

export const LEAD_SORTS = [
  { id: "newest", label: "Newest first" },
  { id: "oldest", label: "Oldest first" },
  { id: "name", label: "Name A–Z" },
  { id: "name-desc", label: "Name Z–A" },
];

const CATEGORY_IDS = new Set(LEAD_CATEGORY_FILTERS.map((item) => item.id));
const SORT_IDS = new Set(LEAD_SORTS.map((item) => item.id));
export const ADMIN_TABS = [
  "overview",
  "inquiries",
  "contact",
  "alerts",
  "rooms",
  "outreach",
];

export function parseLeadFilters(searchParams) {
  const category = String(searchParams?.category || "all");
  const sort = String(searchParams?.sort || "newest");
  const q = String(searchParams?.q || "").trim();
  const tab = String(searchParams?.tab || "overview");
  return {
    category: CATEGORY_IDS.has(category) ? category : "all",
    sort: SORT_IDS.has(sort) ? sort : "newest",
    q,
    tab: ADMIN_TABS.includes(tab) ? tab : "overview",
  };
}

export function adminLeadsHref(filters, extra = {}) {
  const next = { ...filters, ...extra };
  const params = new URLSearchParams();
  if (next.tab && next.tab !== "overview") params.set("tab", next.tab);
  if (next.category && next.category !== "all") {
    params.set("category", next.category);
  }
  if (next.sort && next.sort !== "newest") params.set("sort", next.sort);
  if (next.q) params.set("q", String(next.q).trim());
  const query = params.toString();
  return query ? `/admin?${query}` : "/admin";
}

function leadNameKey(lead) {
  return String(lead.sender_name || "")
    .replace(/^—$/, "")
    .trim()
    .toLowerCase();
}

export function applyLeadFilters(leads, filters, suburbBySlug) {
  const needle = String(filters.q || "")
    .trim()
    .toLowerCase();
  let rows = leads;

  if (filters.category && filters.category !== "all") {
    rows = rows.filter((lead) => leadCategory(lead).key === filters.category);
  }

  if (needle) {
    rows = rows.filter((lead) => {
      const hay = [
        lead.sender_name,
        lead.sender_email,
        lead.sender_phone,
        lead.topic,
        leadTargetLabel(lead, suburbBySlug),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(needle);
    });
  }

  const sorted = [...rows];
  sorted.sort((a, b) => {
    if (filters.sort === "oldest") {
      return new Date(a.created_at) - new Date(b.created_at);
    }
    if (filters.sort === "name" || filters.sort === "name-desc") {
      const an = leadNameKey(a);
      const bn = leadNameKey(b);
      if (!an && bn) return 1;
      if (an && !bn) return -1;
      const cmp = an.localeCompare(bn, "en-AU");
      if (cmp !== 0) {
        return filters.sort === "name-desc" ? -cmp : cmp;
      }
    }
    return new Date(b.created_at) - new Date(a.created_at);
  });
  return sorted;
}
