"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { deleteInquiries } from "@/app/admin/actions";
import { formatLeadDate, leadTargetLabel } from "@/app/admin/lead-utils";
import AdminBulkBar, {
  viewedBulkActions,
} from "@/components/admin/AdminBulkBar";
import AdminCheckbox from "@/components/admin/AdminCheckbox";
import AdminInquiryDelete from "@/components/admin/AdminInquiryDelete";
import AdminNewBadge from "@/components/admin/AdminNewBadge";
import useAdminSelection from "@/components/admin/useAdminSelection";
import { isItemUnseen } from "@/components/admin/useAdminSeen";

const SEARCH_CLASS =
  "w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2 text-sm font-medium text-stone-900 placeholder-stone-400 outline-none transition focus:border-teal-800 focus:bg-white focus:ring-2 focus:ring-teal-900/10 sm:w-64";

const SELECT_CLASS =
  "cursor-pointer rounded-xl border border-stone-200 bg-stone-50/50 px-3 py-2 text-sm font-medium text-stone-800 outline-none transition focus:border-teal-800 focus:bg-white focus:ring-2 focus:ring-teal-900/10";

const RESPONDED_FILTERS = [
  { id: "all", label: "All" },
  { id: "no", label: "Not responded" },
  { id: "yes", label: "Responded" },
];

const SORTS = [
  { id: "newest", label: "Newest first" },
  { id: "oldest", label: "Oldest first" },
  { id: "name", label: "Name A–Z" },
  { id: "name-desc", label: "Name Z–A" },
];

function inquiryStamp(inquiry) {
  return new Date(inquiry.created_at).getTime() || 0;
}

export default function AdminClinicianInquiriesView({
  inquiries,
  suburbBySlug,
  seen,
  markSeen,
  markSeenMany,
  markUnseenMany,
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [respondedFilter, setRespondedFilter] = useState("all");
  const [sort, setSort] = useState("newest");

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    let next = inquiries;

    if (respondedFilter === "yes") {
      next = next.filter((inquiry) => inquiry.responded);
    } else if (respondedFilter === "no") {
      next = next.filter((inquiry) => !inquiry.responded);
    }

    if (needle) {
      next = next.filter((inquiry) => {
        const hay = [
          inquiry.sender_name,
          inquiry.sender_email,
          inquiry.room_title,
          inquiry.room_slug,
          leadTargetLabel(inquiry, suburbBySlug),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return hay.includes(needle);
      });
    }

    const sorted = [...next];
    sorted.sort((a, b) => {
      if (sort === "oldest") return inquiryStamp(a) - inquiryStamp(b);
      if (sort === "name" || sort === "name-desc") {
        const cmp = String(a.sender_name || "").localeCompare(
          String(b.sender_name || ""),
          "en-AU",
        );
        return sort === "name-desc" ? -cmp : cmp;
      }
      return inquiryStamp(b) - inquiryStamp(a);
    });
    return sorted;
  }, [inquiries, query, respondedFilter, sort, suburbBySlug]);

  const selection = useAdminSelection(rows.map((inquiry) => inquiry.id));
  const selectedCount = selection.selectedIds.length;
  const filtered = rows.length !== inquiries.length;
  const nextDateSort = sort === "oldest" ? "newest" : "oldest";
  const nextNameSort = sort === "name" ? "name-desc" : "name";

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-stone-900">
        Clinician inquiries
      </h2>
      <p className="mt-1 text-sm text-stone-500">
        {filtered
          ? `Showing ${rows.length} of ${inquiries.length} inquiries`
          : `${inquiries.length} listing inquir${
              inquiries.length === 1 ? "y" : "ies"
            }. Click a row to follow up.`}
      </p>
      <div className="mt-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {RESPONDED_FILTERS.map((item) => {
            const active = respondedFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setRespondedFilter(item.id)}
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
            placeholder="Search clinician, email, room…"
            className={SEARCH_CLASS}
            aria-label="Search clinician inquiries"
          />
          <label className="flex items-center gap-2 text-sm text-stone-600">
            <span className="shrink-0">Sort</span>
            <select
              className={SELECT_CLASS}
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              {SORTS.map((item) => (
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
            "inquiries",
            selection.selectedIds,
            markSeenMany,
            markUnseenMany,
          ),
          {
            id: "delete",
            label: "Delete",
            tone: "danger",
            pendingLabel: "Deleting…",
            confirmTitle: `Delete ${selectedCount} inquir${
              selectedCount === 1 ? "y" : "ies"
            }?`,
            confirmBody: "This cannot be undone.",
            confirmLabel: "Delete",
            onConfirm: () => deleteInquiries(selection.selectedIds),
          },
        ]}
      />
      <div className="mt-4 overflow-x-auto">
        <table className="w-full table-fixed text-left text-sm">
          <thead>
            <tr className="border-b border-stone-200 text-xs font-semibold uppercase tracking-wider text-stone-500">
              <th className="w-10 py-2 pr-3 font-semibold">
                <AdminCheckbox
                  checked={selection.allSelected}
                  indeterminate={selection.someSelected}
                  onChange={selection.toggleAll}
                  label="Select all inquiries"
                />
              </th>
              <th className="w-[18%] py-2 pr-4 font-semibold">
                <button
                  type="button"
                  onClick={() => setSort(nextNameSort)}
                  className="cursor-pointer hover:text-stone-800"
                >
                  Clinician
                  {sort === "name" ? " ↑" : sort === "name-desc" ? " ↓" : ""}
                </button>
              </th>
              <th className="w-[22%] py-2 pr-4 font-semibold">Room</th>
              <th className="w-[18%] py-2 pr-4 font-semibold">Email</th>
              <th className="w-[11%] py-2 pr-4 font-semibold">Email sent</th>
              <th className="w-[11%] py-2 pr-4 font-semibold">Responded</th>
              <th className="w-[11%] py-2 pr-4 font-semibold">
                <button
                  type="button"
                  onClick={() => setSort(nextDateSort)}
                  className="cursor-pointer hover:text-stone-800"
                >
                  Inquired
                  {sort === "oldest" ? " ↑" : sort === "newest" ? " ↓" : ""}
                </button>
              </th>
              <th className="w-[9%] py-2 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-stone-500">
                  {inquiries.length === 0
                    ? "No clinician inquiries yet."
                    : "No inquiries match these filters."}
                </td>
              </tr>
            ) : (
              rows.map((inquiry) => (
                <tr
                  key={inquiry.id}
                  className="relative cursor-pointer border-b border-stone-100 last:border-0 hover:bg-stone-50"
                >
                  <td className="relative z-10 py-3 pr-3">
                    <AdminCheckbox
                      checked={selection.isSelected(inquiry.id)}
                      onChange={() => selection.toggle(inquiry.id)}
                      label={`Select ${inquiry.sender_name || "inquiry"}`}
                    />
                  </td>
                  <td className="truncate py-3 pr-4 font-medium text-stone-900">
                    <Link
                      href={`/admin/inquiries/${inquiry.id}`}
                      onClick={() => markSeen?.("inquiries", inquiry.id)}
                      className="inline-flex max-w-full items-center gap-2 after:absolute after:inset-0"
                    >
                      <span className="truncate">
                        {inquiry.sender_name || "—"}
                      </span>
                      {isItemUnseen(seen, "inquiries", inquiry.id) ? (
                        <AdminNewBadge />
                      ) : null}
                    </Link>
                  </td>
                  <td
                    className="truncate py-3 pr-4 text-stone-700"
                    title={leadTargetLabel(inquiry, suburbBySlug)}
                  >
                    {leadTargetLabel(inquiry, suburbBySlug)}
                  </td>
                  <td className="truncate py-3 pr-4 text-stone-700">
                    {inquiry.sender_email || "—"}
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        inquiry.email_sent
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                          : "border-amber-200 bg-amber-50 text-amber-800"
                      }`}
                    >
                      {inquiry.email_sent ? "Yes" : "No"}
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        inquiry.responded
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                          : "border-amber-200 bg-amber-50 text-amber-800"
                      }`}
                    >
                      {inquiry.responded ? "Yes" : "No"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap py-3 pr-4 text-stone-700">
                    {formatLeadDate(inquiry.created_at)}
                  </td>
                  <td className="relative z-10 py-3">
                    <AdminInquiryDelete
                      inquiryId={inquiry.id}
                      clinicianName={inquiry.sender_name || "this inquiry"}
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
