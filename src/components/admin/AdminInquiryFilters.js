"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  adminLeadsHref,
  LEAD_CATEGORY_FILTERS,
  LEAD_SORTS,
} from "@/app/admin/lead-utils";

const SELECT_CLASS =
  "cursor-pointer rounded-xl border border-stone-200 bg-stone-50/50 px-3 py-2 text-sm font-medium text-stone-800 outline-none transition focus:border-teal-800 focus:bg-white focus:ring-2 focus:ring-teal-900/10";

const INPUT_CLASS =
  "w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2 text-sm font-medium text-stone-900 placeholder-stone-400 outline-none transition focus:border-teal-800 focus:bg-white focus:ring-2 focus:ring-teal-900/10 sm:w-64";

export default function AdminInquiryFilters({ filters }) {
  const router = useRouter();
  const [query, setQuery] = useState(filters.q);

  useEffect(() => {
    setQuery(filters.q);
  }, [filters.q]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed === filters.q) return undefined;
    const timer = setTimeout(() => {
      router.replace(
        adminLeadsHref(
          {
            category: filters.category,
            sort: filters.sort,
            q: trimmed,
          },
        ),
        { scroll: false },
      );
    }, 280);
    return () => clearTimeout(timer);
  }, [query, filters.q, filters.category, filters.sort, router]);

  return (
    <div className="mt-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {LEAD_CATEGORY_FILTERS.map((item) => {
          const active = filters.category === item.id;
          return (
            <Link
              key={item.id}
              href={adminLeadsHref(filters, { category: item.id })}
              scroll={false}
              className={`inline-flex cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? "border-teal-900 bg-teal-900 text-white"
                  : "border-stone-200 bg-stone-50 text-stone-700 hover:border-stone-300 hover:bg-white"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search name, email, room…"
          className={INPUT_CLASS}
          aria-label="Search inquiries"
        />
        <label className="flex items-center gap-2 text-sm text-stone-600">
          <span className="shrink-0">Sort</span>
          <select
            className={SELECT_CLASS}
            value={filters.sort}
            onChange={(event) =>
              router.replace(
                adminLeadsHref(filters, { sort: event.target.value }),
                { scroll: false },
              )
            }
          >
            {LEAD_SORTS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
