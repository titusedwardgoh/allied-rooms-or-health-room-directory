"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  createClinicOutreach,
  deleteClinicOutreachMany,
} from "@/app/admin/actions";
import { formatLeadDate } from "@/app/admin/lead-utils";
import AdminBulkBar, {
  viewedBulkActions,
} from "@/components/admin/AdminBulkBar";
import AdminCheckbox from "@/components/admin/AdminCheckbox";
import AdminNewBadge from "@/components/admin/AdminNewBadge";
import AdminOutreachDelete from "@/components/admin/AdminOutreachDelete";
import useAdminSelection from "@/components/admin/useAdminSelection";
import { isItemUnseen } from "@/components/admin/useAdminSeen";

const INPUT_CLASS =
  "mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2.5 text-sm font-medium text-stone-900 placeholder-stone-400 outline-none transition focus:border-teal-800 focus:bg-white focus:ring-2 focus:ring-teal-900/10";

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
  { id: "suburb", label: "Suburb A–Z" },
  { id: "suburb-desc", label: "Suburb Z–A" },
];

function contactedStamp(clinic) {
  return new Date(clinic.contacted_at || clinic.created_at).getTime() || 0;
}

export default function AdminOutreachView({
  clinics,
  seen,
  markSeen,
  markSeenMany,
  markUnseenMany,
}) {
  const router = useRouter();
  const [clinicName, setClinicName] = useState("");
  const [email, setEmail] = useState("");
  const [suburb, setSuburb] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [query, setQuery] = useState("");
  const [respondedFilter, setRespondedFilter] = useState("all");
  const [sort, setSort] = useState("newest");

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    setPending(true);
    const result = await createClinicOutreach({
      clinic_name: clinicName,
      email,
      suburb,
    });
    setPending(false);
    if (result?.error) {
      setError(result.error);
      return;
    }
    setClinicName("");
    setEmail("");
    setSuburb("");
    router.refresh();
  }

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    let next = clinics;

    if (respondedFilter === "yes") {
      next = next.filter((clinic) => clinic.responded);
    } else if (respondedFilter === "no") {
      next = next.filter((clinic) => !clinic.responded);
    }

    if (needle) {
      next = next.filter((clinic) => {
        const hay = [clinic.clinic_name, clinic.email, clinic.suburb]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return hay.includes(needle);
      });
    }

    const sorted = [...next];
    sorted.sort((a, b) => {
      if (sort === "oldest") return contactedStamp(a) - contactedStamp(b);
      if (sort === "name" || sort === "name-desc") {
        const cmp = String(a.clinic_name || "").localeCompare(
          String(b.clinic_name || ""),
          "en-AU",
        );
        return sort === "name-desc" ? -cmp : cmp;
      }
      if (sort === "suburb" || sort === "suburb-desc") {
        const cmp = String(a.suburb || "").localeCompare(
          String(b.suburb || ""),
          "en-AU",
        );
        return sort === "suburb-desc" ? -cmp : cmp;
      }
      return contactedStamp(b) - contactedStamp(a);
    });
    return sorted;
  }, [clinics, query, respondedFilter, sort]);

  const selection = useAdminSelection(rows.map((clinic) => clinic.id));
  const selectedCount = selection.selectedIds.length;
  const filtered = rows.length !== clinics.length;
  const nextDateSort = sort === "oldest" ? "newest" : "oldest";
  const nextNameSort = sort === "name" ? "name-desc" : "name";
  const nextSuburbSort = sort === "suburb" ? "suburb-desc" : "suburb";

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-stone-900">Add clinic</h2>
        <p className="mt-1 text-sm text-stone-500">
          Log a clinic you have reached out to.
        </p>
        <form onSubmit={onSubmit} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="block text-sm font-medium text-stone-700">
            Clinic name
            <input
              type="text"
              value={clinicName}
              onChange={(event) => setClinicName(event.target.value)}
              className={INPUT_CLASS}
              placeholder="Uprise Health"
              required
            />
          </label>
          <label className="block text-sm font-medium text-stone-700">
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={INPUT_CLASS}
              placeholder="hello@clinic.com.au"
              required
            />
          </label>
          <label className="block text-sm font-medium text-stone-700">
            Suburb
            <input
              type="text"
              value={suburb}
              onChange={(event) => setSuburb(event.target.value)}
              className={INPUT_CLASS}
              placeholder="Richmond"
              required
            />
          </label>
          <div className="sm:col-span-3 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={pending}
              className="rounded-xl bg-[#0f4c45] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0c3d38] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pending ? "Saving…" : "Add clinic"}
            </button>
            {error ? (
              <p className="text-sm font-medium text-red-700" role="alert">
                {error}
              </p>
            ) : null}
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-stone-900">Outreach list</h2>
        <p className="mt-1 text-sm text-stone-500">
          {filtered
            ? `Showing ${rows.length} of ${clinics.length} clinics`
            : `${clinics.length} clinic${clinics.length === 1 ? "" : "s"} contacted. Click a row to edit.`}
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
              placeholder="Search clinic, email, suburb…"
              className={SEARCH_CLASS}
              aria-label="Search outreach"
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
              "outreach",
              selection.selectedIds,
              markSeenMany,
              markUnseenMany,
            ),
            {
              id: "delete",
              label: "Delete",
              tone: "danger",
              pendingLabel: "Deleting…",
              confirmTitle: `Delete ${selectedCount} clinic${
                selectedCount === 1 ? "" : "s"
              }?`,
              confirmBody:
                "They will be removed from your outreach list. This cannot be undone.",
              confirmLabel: "Delete",
              onConfirm: () =>
                deleteClinicOutreachMany(selection.selectedIds),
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
                    label="Select all clinics"
                  />
                </th>
                <th className="w-[22%] py-2 pr-4 font-semibold">
                  <button
                    type="button"
                    onClick={() => setSort(nextNameSort)}
                    className="cursor-pointer hover:text-stone-800"
                  >
                    Clinic
                    {sort === "name" ? " ↑" : sort === "name-desc" ? " ↓" : ""}
                  </button>
                </th>
                <th className="w-[14%] py-2 pr-4 font-semibold">
                  <button
                    type="button"
                    onClick={() => setSort(nextSuburbSort)}
                    className="cursor-pointer hover:text-stone-800"
                  >
                    Suburb
                    {sort === "suburb"
                      ? " ↑"
                      : sort === "suburb-desc"
                        ? " ↓"
                        : ""}
                  </button>
                </th>
                <th className="w-[20%] py-2 pr-4 font-semibold">Email</th>
                <th className="w-[11%] py-2 pr-4 font-semibold">Email sent</th>
                <th className="w-[11%] py-2 pr-4 font-semibold">Responded</th>
                <th className="w-[11%] py-2 pr-4 font-semibold">
                  <button
                    type="button"
                    onClick={() => setSort(nextDateSort)}
                    className="cursor-pointer hover:text-stone-800"
                  >
                    Contacted
                    {sort === "oldest" ? " ↑" : sort === "newest" ? " ↓" : ""}
                  </button>
                </th>
                <th className="w-[11%] py-2 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-stone-500">
                    {clinics.length === 0
                      ? "No outreach logged yet."
                      : "No clinics match these filters."}
                  </td>
                </tr>
              ) : (
                rows.map((clinic) => (
                  <tr
                    key={clinic.id}
                    className="relative cursor-pointer border-b border-stone-100 last:border-0 hover:bg-stone-50"
                  >
                    <td className="relative z-10 py-3 pr-3">
                      <AdminCheckbox
                        checked={selection.isSelected(clinic.id)}
                        onChange={() => selection.toggle(clinic.id)}
                        label={`Select ${clinic.clinic_name}`}
                      />
                    </td>
                    <td className="truncate py-3 pr-4 font-medium text-stone-900">
                      <Link
                        href={`/admin/outreach/${clinic.id}`}
                        onClick={() => markSeen?.("outreach", clinic.id)}
                        className="inline-flex max-w-full items-center gap-2 after:absolute after:inset-0"
                      >
                        <span className="truncate">{clinic.clinic_name}</span>
                        {isItemUnseen(seen, "outreach", clinic.id) ? (
                          <AdminNewBadge />
                        ) : null}
                      </Link>
                    </td>
                    <td className="truncate py-3 pr-4 text-stone-700">
                      {clinic.suburb}
                    </td>
                    <td className="truncate py-3 pr-4 text-stone-700">
                      {clinic.email}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          clinic.email_sent
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border-amber-200 bg-amber-50 text-amber-800"
                        }`}
                      >
                        {clinic.email_sent ? "Yes" : "No"}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          clinic.responded
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border-amber-200 bg-amber-50 text-amber-800"
                        }`}
                      >
                        {clinic.responded ? "Yes" : "No"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-3 pr-4 text-stone-700">
                      {formatLeadDate(clinic.contacted_at || clinic.created_at)}
                    </td>
                    <td className="relative z-10 py-3">
                      <AdminOutreachDelete
                        clinicId={clinic.id}
                        clinicName={clinic.clinic_name}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
