import { cache } from "react";
import { revalidateTag, unstable_cache } from "next/cache";
import { listingTitle, matchesRoomTypeFilter, slugify } from "@/lib/format";
import { suburbStatsFromRooms } from "@/lib/hubs";
import { mockRooms } from "@/lib/mockData";
import {
  createSupabaseAdminClient,
  createSupabaseClient,
  isSupabaseConfigured,
  roomSelect,
  roomSelectPlain,
} from "@/lib/supabase";

function supabaseReaders() {
  return [createSupabaseAdminClient(), createSupabaseClient()].filter(Boolean);
}

async function queryRooms(run) {
  let lastError = null;
  for (const client of supabaseReaders()) {
    const result = await run(client);
    if (!result.error) return result;
    lastError = result.error;
    console.error("Supabase read:", result.error.message);
  }
  return { data: null, error: lastError };
}

export const ROOMS_CACHE_TAG = "rooms";
export const ROOMS_CACHE_REVALIDATE_SECONDS = 60;

function normalizeDays(days) {
  if (!days) return [];
  return Array.isArray(days) ? days.filter(Boolean) : [days];
}

function filterPublishedRooms(rooms, filters = {}) {
  const { suburb = "", type = "", days = [], max = "" } = filters;
  const cleanSuburb = suburb.trim().toLowerCase();
  const maxCents = max ? parseInt(max, 10) * 100 : null;
  const selectedDays = normalizeDays(days);

  return rooms.filter((room) => {
    if (!room.is_published) return false;
    if (
      cleanSuburb &&
      !String(room.suburb || "").toLowerCase().includes(cleanSuburb)
    ) {
      return false;
    }
    if (!matchesRoomTypeFilter(room.room_type, type)) return false;
    if (
      selectedDays.length > 0 &&
      !selectedDays.some((d) => (room.available_days || []).includes(d))
    ) {
      return false;
    }
    if (maxCents && room.price_per_day_cents > maxCents) return false;
    return true;
  });
}

function normalizeRoom(row) {
  if (!row) return null;
  const host = Array.isArray(row.host) ? row.host[0] : row.host;
  return {
    ...row,
    title: listingTitle(row.title),
    host: host ?? null,
    amenities: row.amenities ?? [],
    available_days: row.available_days ?? [],
    image_urls: row.image_urls ?? [],
  };
}

function statsFromRooms(rooms) {
  return suburbStatsFromRooms(rooms);
}

function applyRoomFilters(query, filters = {}) {
  const { suburb = "", type = "", days = [], max = "" } = filters;
  const cleanSuburb = suburb.trim().toLowerCase();
  const maxCents = max ? parseInt(max, 10) * 100 : null;
  const selectedDays = normalizeDays(days);

  let next = query.eq("is_published", true).order("created_at", { ascending: false });
  if (cleanSuburb) next = next.ilike("suburb", `%${cleanSuburb}%`);
  if (type) next = next.eq("room_type", type);
  if (selectedDays.length > 0) next = next.overlaps("available_days", selectedDays);
  if (maxCents) next = next.lte("price_per_day_cents", maxCents);
  return next;
}

async function fetchPublishedRooms(filters = {}) {
  if (!supabaseReaders().length) {
    return filterPublishedRooms(mockRooms, filters).map(normalizeRoom);
  }

  let { data, error } = await queryRooms((supabase) =>
    applyRoomFilters(supabase.from("rooms").select(roomSelect()), filters),
  );

  if (error) {
    ({ data, error } = await queryRooms((supabase) =>
      applyRoomFilters(supabase.from("rooms").select(roomSelectPlain()), filters),
    ));
  }

  if (error) {
    console.error("Supabase getPublishedRooms:", error.message);
    return [];
  }
  return (data ?? []).map(normalizeRoom);
}

export async function getPublishedRooms(filters = {}) {
  return fetchPublishedRooms(filters);
}

const getCachedPublishedRooms = unstable_cache(
  async () => fetchPublishedRooms(),
  ["published-rooms", String(ROOMS_CACHE_REVALIDATE_SECONDS)],
  {
    revalidate: ROOMS_CACHE_REVALIDATE_SECONDS,
    tags: [ROOMS_CACHE_TAG],
  },
);

export async function getDirectoryRooms(filters = {}) {
  const rooms = await getCachedPublishedRooms();
  return filterPublishedRooms(rooms, filters);
}

export function roomCacheTag(slug) {
  return `room-${String(slug || "").trim()}`;
}

export function revalidateRoomsCache() {
  revalidateTag(ROOMS_CACHE_TAG);
}

export function revalidateRoomCache(slug) {
  const value = String(slug || "").trim();
  if (!value) return;
  revalidateTag(roomCacheTag(value));
}

async function fetchRoomBySlug(slug) {
  if (!supabaseReaders().length) {
    return normalizeRoom(mockRooms.find((room) => room.slug === slug) || null);
  }

  let { data, error } = await queryRooms((supabase) =>
    supabase.from("rooms").select(roomSelect()).eq("slug", slug).maybeSingle(),
  );

  if (error) {
    ({ data, error } = await queryRooms((supabase) =>
      supabase
        .from("rooms")
        .select(roomSelectPlain())
        .eq("slug", slug)
        .maybeSingle(),
    ));
  }

  if (error) {
    console.error("Supabase getRoomBySlug:", error.message);
    return null;
  }
  return normalizeRoom(data);
}

export const getRoomBySlug = cache(async function getRoomBySlug(slug) {
  const value = String(slug || "").trim();
  if (!value) return null;

  return unstable_cache(
    async () => fetchRoomBySlug(value),
    ["room-by-slug", value, String(ROOMS_CACHE_REVALIDATE_SECONDS)],
    {
      revalidate: ROOMS_CACHE_REVALIDATE_SECONDS,
      tags: [ROOMS_CACHE_TAG, roomCacheTag(value)],
    },
  )();
});

export async function getFeaturedRooms(limit = 6) {
  const rooms = await getDirectoryRooms();
  return rooms.slice(0, limit);
}

function similarScore(candidate, room) {
  const suburb = String(room?.suburb || "").trim().toLowerCase();
  const candidateSuburb = String(candidate?.suburb || "").trim().toLowerCase();
  const price = Number(room?.price_per_day_cents) || 0;
  const candidatePrice = Number(candidate?.price_per_day_cents) || 0;
  let score = 0;
  if (suburb && candidateSuburb === suburb) score += 4;
  if (room?.room_type && candidate?.room_type === room.room_type) score += 2;
  score -= Math.min(2, Math.abs(candidatePrice - price) / 5000);
  return score;
}

export async function getSimilarRooms(room, limit = 3) {
  if (!room || limit < 1) return [];

  const rooms = await getDirectoryRooms();
  const currentId = room.id;
  const currentSlug = room.slug;

  return rooms
    .filter(
      (candidate) =>
        candidate &&
        candidate.id !== currentId &&
        candidate.slug !== currentSlug,
    )
    .sort((a, b) => {
      const scoreDiff = similarScore(b, room) - similarScore(a, room);
      if (scoreDiff !== 0) return scoreDiff;
      return (
        new Date(b.created_at || 0).getTime() -
        new Date(a.created_at || 0).getTime()
      );
    })
    .slice(0, limit);
}

export async function getSuburbStats() {
  return statsFromRooms(await getDirectoryRooms());
}

export function usingSupabase() {
  return isSupabaseConfigured();
}

export async function uniqueSlug(admin, title, suburb) {
  const base = slugify(`${title}-${suburb}`) || "room";
  let slug = base;
  let n = 2;

  while (n < 50) {
    const { data, error } = await admin
      .from("rooms")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    if (error) return { error: error.message };
    if (!data) return { slug };
    slug = `${base}-${n}`;
    n += 1;
  }

  return { slug: `${base}-${Date.now()}` };
}

export async function insertPublishedRoom(admin, room) {
  return admin.from("rooms").insert(room).select("id, slug").single();
}

export async function updateRoomById(admin, roomId, fields) {
  return admin.from("rooms").update(fields).eq("id", roomId).select("id, slug").single();
}

export async function updateRoomImageUrls(admin, roomId, imageUrls) {
  return admin.from("rooms").update({ image_urls: imageUrls }).eq("id", roomId);
}

export async function publishRoomBySlug(admin, slug) {
  return admin
    .from("rooms")
    .update({ is_published: true })
    .eq("slug", slug)
    .select("id, slug")
    .single();
}
