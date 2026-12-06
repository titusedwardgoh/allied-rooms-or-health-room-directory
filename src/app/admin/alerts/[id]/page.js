import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/adminAuth";
import { displaySuburbName, hrefForSuburb } from "@/lib/locations";
import { createSupabaseAdminClient } from "@/lib/supabase";
import {
  formatLeadDate,
  formatLeadDays,
  leadCategory,
} from "@/app/admin/lead-utils";
import MarkAdminItemSeen from "@/components/admin/MarkAdminItemSeen";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Suburb alert",
  robots: { index: false, follow: false },
};

export default async function AdminAlertPage({ params }) {
  await requireAdmin();
  const { id } = await params;
  const admin = createSupabaseAdminClient();
  if (!admin) notFound();

  const { data: alert, error } = await admin
    .from("room_alerts")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) console.error("Admin alert:", error.message);
  if (!alert) notFound();

  const suburbName = displaySuburbName(alert.suburb);
  const browseHref = hrefForSuburb(suburbName) || "/rooms";
  const days = formatLeadDays(alert.days);
  const category = leadCategory({ kind: "alert" });

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <MarkAdminItemSeen tab="alerts" id={alert.id} />
      <Link
        href="/admin?tab=alerts"
        className="text-sm font-semibold text-[#0f4c45] underline-offset-2 hover:underline"
      >
        ← Back to suburb inquiries
      </Link>

      <header className="mt-6 mb-6">
        <p className="text-xs font-bold uppercase tracking-wider text-[#0f4c45]">
          Suburb alert
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-stone-900">
          {suburbName || "Suburb alert"}
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          {formatLeadDate(alert.created_at, true)}
        </p>
      </header>

      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <span
          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${category.className}`}
        >
          {category.label}
        </span>
        <p className="mt-3 text-sm leading-relaxed text-stone-700">
          This clinician asked to be notified when a sessional room is listed in{" "}
          <span className="font-semibold text-stone-900">
            {suburbName || alert.suburb}
          </span>
          .
        </p>

        <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-stone-100 pt-6 sm:grid-cols-2">
          <Detail label="Email">
            {alert.email ? (
              <a
                href={`mailto:${alert.email}`}
                className="font-medium text-[#0f4c45] underline-offset-2 hover:underline"
              >
                {alert.email}
              </a>
            ) : (
              "—"
            )}
          </Detail>
          <Detail label="Suburb">
            <Link
              href={browseHref}
              className="font-medium text-[#0f4c45] underline-offset-2 hover:underline"
            >
              {suburbName || alert.suburb}
            </Link>
          </Detail>
          <Detail label="Preferred days">{days || "Any day"}</Detail>
          <Detail label="Last updated">
            {formatLeadDate(alert.updated_at || alert.created_at, true)}
          </Detail>
        </dl>
      </section>
    </main>
  );
}

function Detail({ label, children }) {
  return (
    <div>
      <dt className="text-xs font-bold uppercase tracking-wider text-stone-500">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-stone-800">{children}</dd>
    </div>
  );
}
