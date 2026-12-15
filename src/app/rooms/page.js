import { Suspense } from "react";
import Link from "next/link";
import MarkListingOrigin from "@/components/MarkListingOrigin";
import SearchBar from "@/components/SearchBar";
import { FadeIn } from "@/components/FadeIn";
import { parseRoomSort } from "@/lib/roomsSort";
import { getSuburbStats } from "@/lib/db/rooms";
import { SUBURB_HUBS } from "@/lib/hubs";
import RoomsResults, { RoomsResultsFallback } from "./RoomsResults";

const KNOWN_SUBURBS = [...Object.keys(SUBURB_HUBS), "Frankston"];
const FALLBACK_PILLS = [
  "Camberwell",
  "South Yarra",
  "Richmond",
  "Hawthorn",
  "Frankston",
];

const MELBOURNE_META = {
  title: "Sessional Allied Health & Psychology Rooms for Rent in Melbourne",
  description:
    "Browse transparent daily rates for sessional consulting rooms across Melbourne CBD, Camberwell, South Yarra, Richmond, Hawthorn, and Frankston.",
};

function formatSuburbName(suburb) {
  const trimmed = String(suburb || "")
    .trim()
    .replace(/-/g, " ");
  if (!trimmed) return "";
  const match = KNOWN_SUBURBS.find(
    (name) => name.toLowerCase() === trimmed.toLowerCase(),
  );
  if (match) return match;
  return trimmed
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

export async function generateMetadata({ searchParams }) {
  const params = await searchParams;
  const suburb = formatSuburbName(params.suburb);

  if (suburb) {
    return {
      title: `Sessional Consulting & Psychology Rooms for Rent in ${suburb}`,
      description: `Browse transparent daily rates for sessional allied health and therapy rooms in ${suburb}, VIC. Book directly with host practices.`,
      alternates: { canonical: "/rooms" },
    };
  }

  return {
    ...MELBOURNE_META,
    alternates: { canonical: "/rooms" },
  };
}

function toDayArray(day) {
  if (!day) return [];
  return Array.isArray(day) ? day : [day];
}

function roomsClearHref(sort) {
  const params = new URLSearchParams();
  if (sort && sort !== "newest") params.set("sort", sort);
  const query = params.toString();
  return query ? `/rooms?${query}` : "/rooms";
}

export default async function RoomsPage({ searchParams }) {
  const params = await searchParams;
  const suburb = params.suburb ?? "";
  const type = params.type ?? "";
  const days = toDayArray(params.day);
  const max = params.max ?? "";
  const sort = parseRoomSort(params.sort);
  const hasFilters = Boolean(suburb || type || days.length || max);
  const clearHref = roomsClearHref(sort);
  const resultsKey = [suburb, type, days.join(","), max, sort].join("|");
  const stats = await getSuburbStats();
  const pillSuburbs = (
    stats?.length ? stats.map((item) => item.suburb) : FALLBACK_PILLS
  ).slice(0, 5);

  return (
    <main className="min-h-screen bg-stone-50">
      <Suspense fallback={null}>
        <MarkListingOrigin from="search" />
      </Suspense>
      <div className="mx-auto max-w-6xl px-4 pt-12 sm:px-6 lg:px-8 2xl:max-w-page-inset">
        <div className="mx-auto max-w-4xl text-center">
          <FadeIn>
            <span className="inline-block rounded-full bg-stone-200/60 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-stone-700">
              Directory
            </span>
          </FadeIn>
          <FadeIn delay={0.08}>
            <h1 className="mt-6 font-sans text-4xl font-black tracking-tight text-stone-900 sm:text-5xl sm:leading-[1.1]">
              Sessional Allied Health & Psychology Rooms for Rent in{" "}
              <span className="text-teal-900">Melbourne</span>
            </h1>
          </FadeIn>
          <FadeIn delay={0.16}>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-stone-600 sm:text-lg">
              Find and book sessional consulting suites across Greater
              Melbourne with transparent daily rates, direct host inquiries,
              and zero booking fees.
            </p>
          </FadeIn>
          <FadeIn delay={0.2}>
            <nav
              aria-label="Popular Melbourne hubs"
              className="mt-6 flex flex-wrap items-center justify-center gap-2"
            >
              {pillSuburbs.map((name) => {
                const active =
                  suburb.trim().toLowerCase() === name.toLowerCase();
                return (
                  <Link
                    key={name}
                    href={
                      active
                        ? clearHref
                        : `/rooms?suburb=${encodeURIComponent(name)}`
                    }
                    aria-current={active ? "true" : undefined}
                    aria-label={
                      active ? `Clear ${name} suburb filter` : undefined
                    }
                    className={`inline-flex items-center justify-center rounded-full border px-4 py-2 text-sm font-semibold transition duration-200 ${
                      active
                        ? "z-10 scale-[1.04] border-teal-900 bg-teal-900 text-white shadow-md shadow-teal-900/25 hover:bg-teal-950"
                        : "border-stone-200 bg-stone-50 text-stone-800 shadow-2xs hover:border-teal-900/20 hover:bg-white hover:text-teal-950 hover:shadow-sm"
                    }`}
                  >
                    {name}
                  </Link>
                );
              })}
            </nav>
          </FadeIn>
        </div>

        <FadeIn delay={0.28} className="mt-12">
          <SearchBar
            suburb={suburb}
            roomType={type}
            days={days}
            maxPrice={max}
            sort={sort}
          />
        </FadeIn>
      </div>

      <div className="mx-auto max-w-6xl px-4 pt-12 pb-12 sm:px-6 lg:px-8 2xl:max-w-page-inset min-[1720px]:!max-w-[106rem]">
        <Suspense key={resultsKey} fallback={<RoomsResultsFallback />}>
          <RoomsResults
            suburb={suburb}
            type={type}
            days={days}
            max={max}
            sort={sort}
            hasFilters={hasFilters}
            clearHref={clearHref}
          />
        </Suspense>
      </div>
    </main>
  );
}
