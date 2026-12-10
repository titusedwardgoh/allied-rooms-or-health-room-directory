import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { revalidateRoomCache, revalidateRoomsCache } from "@/lib/db/rooms";

export const dynamic = "force-dynamic";

function expectedSecret() {
  return String(
    process.env.REVALIDATE_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "",
  ).trim();
}

function providedSecret(request) {
  const header = request.headers.get("authorization") || "";
  const bearer = header.replace(/^Bearer\s+/i, "").trim();
  const webhook = String(request.headers.get("x-webhook-secret") || "").trim();
  const query = String(request.nextUrl.searchParams.get("secret") || "").trim();
  return bearer || webhook || query;
}

function isAuthorized(request) {
  const expected = expectedSecret();
  const provided = providedSecret(request);
  return Boolean(expected && provided && provided === expected);
}

function slugFromPayload(body, request) {
  const querySlug = String(request.nextUrl.searchParams.get("slug") || "").trim();
  if (querySlug) return querySlug;
  return String(
    body?.record?.slug || body?.old_record?.slug || body?.slug || "",
  ).trim();
}

function bustRoomCaches(slug) {
  revalidateRoomsCache();
  if (slug) revalidateRoomCache(slug);
  revalidatePath("/");
  revalidatePath("/rooms");
  if (slug) revalidatePath(`/rooms/${slug}`);
  revalidatePath("/locations", "layout");
}

function respond(request, body = {}) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const slug = slugFromPayload(body, request);
  bustRoomCaches(slug);
  return NextResponse.json({ ok: true, slug: slug || null });
}

export async function GET(request) {
  return respond(request);
}

export async function POST(request) {
  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  return respond(request, body);
}
