import { Suspense } from "react";
import Link from "next/link";
import SearchBar from "@/components/SearchBar";
import RoomCard from "@/components/RoomCard";
import MarkListingOrigin from "@/components/MarkListingOrigin";
import SuburbBento from "@/components/SuburbBento";
import { FadeIn, FadeInOnView, Stagger, StaggerItem } from "@/components/FadeIn";
import { CONTACT_EMAIL } from "@/lib/contact";
import { getFeaturedRooms, getSuburbStats } from "@/lib/db/rooms";
import { SITE_URL } from "@/lib/site";

function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "AlliedRooms",
    url: SITE_URL,
    logo: `${SITE_URL}/apple-icon.png`,
    email: CONTACT_EMAIL,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Melbourne",
      addressRegion: "VIC",
      addressCountry: "AU",
    },
    areaServed: {
      "@type": "City",
      name: "Melbourne",
    },
    description:
      "Peer-to-peer directory of sessional allied health and consulting rooms for rent across Melbourne.",
  };
}

async function HomeHubs() {
  const stats = await getSuburbStats();
  return <SuburbBento stats={stats} />;
}

async function HomeFeatured() {
  const featured = await getFeaturedRooms(8);

  if (!featured.length) return null;

  return (
    <Stagger className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 min-[1720px]:!grid-cols-4">
      {featured.map((room) => (
        <StaggerItem key={room.id} className="h-full">
          <RoomCard room={room} />
        </StaggerItem>
      ))}
    </Stagger>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen bg-stone-50">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organizationJsonLd()).replace(/</g, "\\u003c"),
        }}
      />
      <Suspense fallback={null}>
        <MarkListingOrigin from="home" />
      </Suspense>
      <section className="relative px-6 pb-6 pt-12 sm:px-8 sm:pb-8">
        <div className="mx-auto max-w-6xl text-center 2xl:max-w-page">
          <FadeIn>
            <span className="inline-block rounded-full bg-stone-200/60 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-stone-700">
              Melbourne Allied Health
            </span>
          </FadeIn>

          <FadeIn delay={0.08}>
            <h1 className="mt-6 font-sans text-4xl font-extrabold tracking-tight text-stone-900 sm:text-6xl sm:leading-[1.1] 2xl:text-7xl">
              Find consulting rooms, <br className="hidden sm:inline" />
              <span className="font-extrabold text-teal-900">by the day.</span>
            </h1>
          </FadeIn>

          <FadeIn delay={0.16}>
            <p className="mx-auto mt-4 max-w-xl text-base text-stone-600 sm:text-lg">
              Book Professional Allied Health and Clinical Spaces across
              Melbourne with transparent daily rates and flexible terms.
            </p>
          </FadeIn>

          <FadeIn delay={0.24} className="mt-8 sm:mt-12">
            <SearchBar />
          </FadeIn>
        </div>
      </section>

      <FadeInOnView className="mx-auto max-w-6xl px-6 py-6 sm:px-8 sm:pt-8 sm:pb-12 2xl:max-w-page">
        <div className="mb-6">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
            Explore Locations
          </span>
          <h2 className="font-display text-2xl font-bold text-stone-900">
            Popular Melbourne Hubs
          </h2>
        </div>
        <Suspense fallback={<div className="min-h-[14rem] sm:min-h-[16rem]" />}>
          <HomeHubs />
        </Suspense>
      </FadeInOnView>

      <section className="mx-auto max-w-6xl px-6 py-6 sm:px-8 sm:py-12 2xl:max-w-page-inset min-[1720px]:!max-w-[106rem]">
        <FadeInOnView className="mb-6 flex flex-col items-start gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
              Highlights
            </span>
            <h2 className="font-display text-2xl font-bold text-stone-900">
              Recently Listed Rooms
            </h2>
          </div>
          <Link
            href="/rooms"
            className="text-sm font-bold text-teal-950 hover:underline"
          >
            View all →
          </Link>
        </FadeInOnView>
        <Suspense fallback={<div className="min-h-[16rem] sm:min-h-[20rem]" />}>
          <HomeFeatured />
        </Suspense>
      </section>
    </main>
  );
}
